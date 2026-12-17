import urllib.request, webbrowser, json, subprocess, sys
from pathlib import Path
url = 'http://127.0.0.1:3819'
if len(list(Path('frontend/photos').glob('*.jpg'))) < 20:
    subprocess.Popen([sys.executable,'backend/photos.py'],stdout=subprocess.DEVNULL,
                     stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
try:
    with urllib.request.urlopen(url+'/login',timeout=2) as response:
        if b'MealMint' not in response.read():
            sys.exit('Close the older server on port 3819 and try again.')
    webbrowser.open(url)
except OSError:
    subprocess.run([sys.executable,'backend/server.py','--open'],check=True)
