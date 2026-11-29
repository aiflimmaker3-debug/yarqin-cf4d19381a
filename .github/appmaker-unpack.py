import hashlib, io, json, os, sys, zipfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
folder = os.path.join(root, 'appmaker-web')
manifest = os.path.join(folder, 'manifest.json')
if not os.path.exists(manifest):
    print('APP MAKER: web files are already in place.')
    sys.exit(0)
m = json.load(open(manifest, encoding='utf-8'))
data = b''.join(open(os.path.join(folder, 'part-%03d.bin' % (i + 1)), 'rb').read() for i in range(int(m['parts'])))
if hashlib.sha256(data).hexdigest() != m['sha256']:
    sys.exit('APP MAKER: web bundle checksum mismatch, please build again.')
target = os.path.realpath(os.path.join(root, m['target']))
count = 0
with zipfile.ZipFile(io.BytesIO(data)) as z:
    for info in z.infolist():
        if info.is_dir():
            continue
        out = os.path.realpath(os.path.join(target, info.filename))
        if not out.startswith(target + os.sep):
            sys.exit('APP MAKER: unsafe path in bundle: ' + info.filename)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'wb') as f:
            f.write(z.read(info))
        count += 1
print('APP MAKER: unpacked %d web files into %s' % (count, m['target']))
