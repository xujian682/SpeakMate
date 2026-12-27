from pathlib import Path
import hashlib, json, os, shutil, subprocess, sys, urllib.request, zipfile
root = Path(__file__).resolve().parent
out = root / 'dist'
out.mkdir(exist_ok=True)
bundle = out / 'bundle'
runtime = bundle / 'runtime'
model = bundle / 'model'
def fetch(url, dest, expected):
    if not dest.exists():
        urllib.request.urlretrieve(url, dest)
    if hashlib.sha256(dest.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Checksum mismatch: {dest}')
if __name__ == '__main__':
    if sys.platform != 'win32' or sys.version_info[:2] != (3,13) or sys.maxsize < 2**32:
        sys.exit('Build with 64-bit CPython 3.13 on Windows.')
    if bundle.exists():
        sys.exit('Use a clean checkout or rename dist/bundle before building.')
    runtime.mkdir(parents=True)
    model.mkdir()
    archive = out / 'python.zip'
    fetch('https://www.python.org/ftp/python/3.13.14/python-3.13.14-embed-amd64.zip', archive,
          '90b4e5b9898b72d744650524bff92377c367f44bd5fbd09e3148656c080ad907')
    with zipfile.ZipFile(archive) as z:
        z.extractall(runtime)
    subprocess.run([sys.executable,'-m','pip','install','--no-compile','--only-binary=:all:',
                    '--target',str(runtime),'-r',str(root/'requirements.lock')],check=True)
    for name, digest in json.loads((root/'model.json').read_text()).items():
        fetch('https://huggingface.co/Systran/faster-whisper-base.en/resolve/3d3d5dee26484f91867d81cb899cfcf72b96be6c/'+name,model/name,digest)
def package(bundle, out):
    for name in ['server.py','SpeakMate.cmd','README.md','LICENSE','NOTICE.md','requirements.lock']:
        shutil.copy2(root/name,bundle/name)
    shutil.copytree(root/'extension',bundle/'extension',dirs_exist_ok=True)
    zip_path=out/'bundle.zip'
    with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED,compresslevel=2) as z:
        for p in sorted(bundle.rglob('*')):
            if p.is_file() and '__pycache__' not in p.parts and p.name!='direct_url.json' and 'bin' not in p.relative_to(bundle).parts[:2]:
                z.write(p,p.relative_to(bundle))
    target=out/'SpeakMate-0.1.0-win-x64.exe'
    compiler=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    subprocess.run([str(compiler),'/nologo','/platform:x64','/optimize+','/r:System.IO.Compression.dll',
        '/r:System.IO.Compression.FileSystem.dll','/r:System.Windows.Forms.dll','/r:Microsoft.CSharp.dll',
        f'/resource:{zip_path},bundle.zip',f'/out:{target}',str(root/'Setup.cs')],check=True)
    (out/'SHA256SUMS.txt').write_text(hashlib.sha256(target.read_bytes()).hexdigest()+'  '+target.name+'\n')
if __name__ == '__main__':
    package(bundle,out)
