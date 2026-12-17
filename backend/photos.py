"""Cache dish photographs locally for the next offline presentation."""
import json, urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

root = Path(__file__).resolve().parents[1]
folder = root/'frontend'/'photos'
folder.mkdir(parents=True,exist_ok=True)
sources = json.loads((root/'database'/'photos.json').read_text('utf8'))

def download(i):
    path = folder/f'{i}.jpg'
    if path.exists():
        return True
    for page,url in sources[i]:
        try:
            req = urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Accept':'image/jpeg,image/png,image/webp'})
            with urllib.request.urlopen(req,timeout=7) as response:
                data = response.read(10000000)
            if 2000<len(data)<10000000 and data.startswith((b'\xff\xd8',b'\x89PNG',b'RIFF')):
                path.write_bytes(data)
                return True
        except Exception as error:
            last = error
    print('Could not download photo',i,locals().get('last',''))
    return False

if __name__=='__main__':
    with ThreadPoolExecutor(5) as pool:
        print(sum(pool.map(download,range(len(sources)))),'of',len(sources),'photos available offline')
