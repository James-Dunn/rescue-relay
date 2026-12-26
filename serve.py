"""Serve only the prototype on loopback. --qa adds project-local checks and cover."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
APP = ROOT/'app'

def routes(qa):
    files={'/'+p.relative_to(APP).as_posix():p for p in APP.rglob('*')
           if p.is_file() and not p.is_symlink() and p.suffix in {'.html','.js','.css','.svg','.webp','.woff2','.txt'}}
    files['/']=APP/'index.html'
    standalone=ROOT/'release'/'Relay.html'
    if standalone.is_file() and not standalone.is_symlink():
        files['/Relay.html']=standalone
    if qa:
        for name in ['checks.html','checks.js','cover.html','cover.css','walkthrough.html','walkthrough.js']:
            files['/'+name]=ROOT/'tests'/name
        files['/axe.min.js']=ROOT/'.work/node_modules/axe-core/axe.min.js'
    return files

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_head(self):
        path=urlsplit(self.path).path
        if self.headers.get('Host') not in {f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}'}:
            self.send_error(400)
            return None
        dest=self.server.routes.get(path)
        if not dest or not dest.is_file():
            self.send_error(404)
            return None
        self.send_response(200)
        self.send_header('Content-Type',self.guess_type(str(dest)))
        self.send_header('Content-Length',str(dest.stat().st_size))
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','SAMEORIGIN' if self.server.qa else 'DENY')
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        return dest.open('rb')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--port',type=int,default=8766)
    p.add_argument('--qa',action='store_true')
    args=p.parse_args()
    server=ThreadingHTTPServer(('127.0.0.1',args.port),Handler)
    server.qa=args.qa
    server.routes=routes(args.qa)
    print(f'Relay on http://127.0.0.1:{args.port}/',flush=True)
    server.serve_forever()
