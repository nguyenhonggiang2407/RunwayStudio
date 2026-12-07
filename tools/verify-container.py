"""Read-only acceptance against the disposable Compose demo on loopback."""
import hashlib
import argparse
import json
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlsplit

parser = argparse.ArgumentParser()
parser.add_argument('--base-url', default='http://127.0.0.1:8080')
base = parser.parse_args().base_url.rstrip('/')
url = urlsplit(base)
assert url.scheme == 'http' and url.hostname == '127.0.0.1' and not url.username and not url.password and not url.path and not url.query and not url.fragment, 'Disposable loopback URL required'
def read(path):
    return urlopen(base + path, timeout=10)
with read('/actuator/health/readiness') as response:
    assert json.load(response)['status'] == 'UP'
with read('/api/products') as response:
    products = json.load(response)
assert products and any(p['variants'] for p in products), 'Demo catalog not initialized'
manifest = json.loads((Path(__file__).resolve().parents[1] / 'src/main/resources/licensed-photo-manifest.json').read_text())
sample = next(f for f in manifest['files'] if f['path'].endswith('-800.avif'))
with read(sample['path']) as response:
    assert response.headers.get_content_type() == 'image/avif'
    assert hashlib.sha256(response.read()).hexdigest() == sample['sha256']
print('PASS Compose health, real catalog and packaged AVIF bytes/MIME; loopback fixture only.')
