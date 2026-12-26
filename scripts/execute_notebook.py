"""Execute a fresh notebook from an empty directory and compare outputs."""
from pathlib import Path
import json
import tempfile
import nbformat
from nbclient import NotebookClient
root=Path(__file__).resolve().parents[1]
path=root/'submission/relay.ipynb'
doc=nbformat.read(path,as_version=4)
(root/'.work').mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=root/'.work') as td:
    out=Path(td)
    client=NotebookClient(doc,timeout=180,kernel_name='python3',record_timing=False,
                          resources={'metadata':{'path':str(out)}})
    client.execute()
    assert (out/'model.js').read_bytes()==(root/'app/model.js').read_bytes()
    assert (out/'trial.js').read_bytes()==(root/'app/trial.js').read_bytes()
    for name in ['evaluation.json','stress.json','economics.json']:
        assert json.loads((out/name).read_text())==json.loads((root/'results'/name).read_text())
    assert all(c.execution_count for c in doc.cells if c.cell_type=='code')
    nbformat.validate(doc)
    nbformat.write(doc,path)
    summary={'run':'clean local Python kernel, CPU','cells':len(doc.cells),
             'code_cells':sum(c.cell_type=='code' for c in doc.cells),
             'outputs_equal':['app/model.js','app/trial.js','results/evaluation.json','results/stress.json','results/economics.json']}
    (root/'results/notebook.json').write_text(json.dumps(summary,indent=2)+'\n')
    print(summary)
