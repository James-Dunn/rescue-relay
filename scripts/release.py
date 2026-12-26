"""Assemble an offline demo and source archive. No deployment or network access."""
from base64 import b64encode
from hashlib import sha256
from html import escape
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import re

root=Path(__file__).resolve().parents[1]
app=root/'app'
release=root/'release'
release.mkdir(exist_ok=True)

def uri(name,mime):
    return 'data:'+mime+';base64,'+b64encode((app/name).read_bytes()).decode()

def policy(s):
    return "'sha256-"+b64encode(sha256(s.encode()).digest()).decode()+"'"

def single():
    html=(app/'index.html').read_text()
    css=(app/'style.css').read_text()
    js=[]
    for path in ('model.js','trial.js','core.js','pilot.js','ui.js'):
        body=(app/path).read_text()
        if path=='ui.js':
            body=body.replace('src="night.webp"', 'src="'+uri('night.webp','image/webp')+'"')
        assert '</script' not in body.lower()
        js.append(body)
        html=html.replace('<script defer src="'+path+'"></script>','')
    for font in ['dm-sans','fraunces','italic']:
        name='fonts/'+font+'.woff2'
        css=css.replace('url('+name+')','url('+uri(name,'font/woff2')+')')
    html=html.replace('="mark.svg"','="'+uri('mark.svg','image/svg+xml')+'"')
    html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
    html=html.replace('</body>',''.join('<script>'+body+'</script>' for body in js)+'</body>')
    html=html.replace("script-src 'self'",'script-src '+' '.join(map(policy,js)))
    html=html.replace("style-src 'self'",'style-src '+policy(css)).replace("font-src 'self'",'font-src data:')
    notices=[(root/'LICENSE').read_text(),(root/'NOTICE.md').read_text()]+[p.read_text() for p in sorted((app/'fonts').glob('*.txt'))]
    html=html.replace('</body>','<template id="licenses"><pre>'+escape('\n'.join(notices))+'</pre></template>\n</body>')
    # Fail the build if a new runtime dependency would break offline use.
    assert not re.search(r'''(?:src|href)=["'](?!data:|#)''',html)
    assert not re.search(r'url\((?!data:)',css)
    assert html.count('<script>')==len(js)
    for body in js+[css]:
        assert policy(body) in html
    path=release/'Relay.html'
    path.write_text(html)
    return path

def bundle():
    single_path=single()
    files=[root/p for p in ['README.md','LICENSE','NOTICE.md','requirements.txt','requirements-dev.txt','serve.py','.gitignore']]
    for folder in ('app','docs','model','results','scripts','submission','tests'):
        files.extend(p for p in sorted((root/folder).rglob('*')) if p.is_file() and not p.is_symlink()
                     and '__pycache__' not in p.parts and not p.name.startswith('.') and p.suffix not in {'.pyc','.dat'})
    files.append(single_path)
    archive=release/'Relay.zip'
    manifest=[]
    def put(name,content):
        # A constant timestamp keeps archive hashes stable between builds.
        info=ZipInfo('relay/'+name,(2026,12,26,0,0,0))
        info.create_system=3
        info.external_attr=0o100644<<16
        z.writestr(info,content,compress_type=ZIP_DEFLATED,compresslevel=8)
    with ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=8) as z:
        for path in files:
            name=path.relative_to(root).as_posix()
            blob=path.read_bytes()
            if path.suffix in {'.js','.py','.css','.html','.txt','.md','.ipynb','.json'}:
                assert not any(s in blob for s in (b'/Use'+b'rs/', b'PRIVATE '+b'KEY-----',b'sediment'+b'://')),name
            put(name,blob)
            manifest.append(sha256(blob).hexdigest()+'  '+name)
        put('SHA256SUMS','\n'.join(manifest)+'\n')
    with ZipFile(archive) as z:
        assert z.testzip() is None
    print(f'{len(files)} files, archive {archive.stat().st_size} bytes, standalone {single_path.stat().st_size} bytes')
    print('SHA256',sha256(archive.read_bytes()).hexdigest())

if __name__=='__main__':
    bundle()
