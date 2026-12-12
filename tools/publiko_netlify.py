import json, os, shutil, subprocess, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = 'C:\\Users\\MINUE\\apostle_icons_sot'
UPD_DIR = 'C:\\Desktop\\perditesime-app'
IMG_DIR = os.path.join(ROOT, 'img')
DST_DIR = os.path.join(IMG_DIR, 'apostujt')
LIVE_DIR = os.path.join(ROOT, 'dist', 'github_live')
REPO_URL = 'https://github.com/Nelo1231/fjala-e-shenjte-live.git'
IMAZHET_JSON = os.path.join(ROOT, 'data', 'imazhet.json')
HEQUR_JSON = os.path.join(ROOT, 'data', 'imazhet_hequr.json')
MAX_BYTES = 400 * 1024
def convert_to_webp(src_path, dst_path):
    with Image.open(src_path) as im:
        im = im.convert('RGBA') if im.mode in ('RGBA', 'P') else im.convert('RGB')
        im.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
        for q in (85, 78, 70, 62, 52):
            im.save(dst_path, 'WEBP', quality=q, method=6)
            if os.path.getsize(dst_path) <= MAX_BYTES:
                break
def sync_images():
    os.makedirs(DST_DIR, exist_ok=True)
    removed = set()
    if os.path.exists(HEQUR_JSON):
        try:
            hd = json.load(open(HEQUR_JSON, encoding='utf-8'))
            items = hd.get('images', hd) if isinstance(hd, dict) else hd
            for it in items:
                removed.add(it['file'] if isinstance(it, dict) and 'file' in it else str(it))
        except Exception:
            pass
    converted = 0
    if os.path.isdir(SRC_DIR):
        for fname in sorted(os.listdir(SRC_DIR)):
            if not fname.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
                continue
            stem = os.path.splitext(fname)[0]
            webp_name = ('ig_' + stem + '.webp') if not fname.startswith('ig_') else (stem + '.webp')
            rel_path = 'img/apostujt/' + webp_name
            if rel_path in removed:
                continue
            dst_path = os.path.join(DST_DIR, webp_name)
            if not os.path.exists(dst_path):
                convert_to_webp(os.path.join(SRC_DIR, fname), dst_path)
                converted += 1
                print('U konvertua: ' + webp_name)
    data = json.load(open(IMAZHET_JSON, encoding='utf-8'))
    images = data.setdefault('images', [])
    existing = {im.get('file') for im in images}
    added = 0
    for cat in sorted(os.listdir(IMG_DIR)):
        cat_dir = os.path.join(IMG_DIR, cat)
        if not os.path.isdir(cat_dir):
            continue
        for fname in sorted(os.listdir(cat_dir)):
            if not fname.lower().endswith(('.webp', '.jpg', '.jpeg', '.png')):
                continue
            rel_path = 'img/' + cat + '/' + fname
            if rel_path in removed or rel_path in existing:
                continue
            is_ig = (cat == 'apostujt' and fname.startswith('ig_'))
            images.append({'file': rel_path, 'cat': cat, 'title': 'Ikone e shenjte (@apostle_icons)' if is_ig else ('Ikone / imazh (' + cat + ')'), 'author': '@apostle_icons' if is_ig else 'Fjala e Shenjte', 'license': 'Instagram' if is_ig else 'Koleksion', 'source': 'https://www.instagram.com/apostle_icons/' if is_ig else ''})
            existing.add(rel_path)
            added += 1
    before = len(images)
    images[:] = [im for im in images if not im.get('file', '').startswith('img/') or os.path.exists(os.path.join(ROOT, im['file'].replace('/', os.sep)))]
    deleted = before - len(images)
    if added or deleted:
        with open(IMAZHET_JSON, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print('data/imazhet.json u perditesua: +' + str(added) + ' te reja, -' + str(deleted) + ' te hequra.')
    subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'tools', 'build_data.py')], check=True, stdout=subprocess.DEVNULL)
    return converted, added, deleted
def deploy_github():
    os.makedirs(LIVE_DIR, exist_ok=True)
    if not os.path.isdir(os.path.join(LIVE_DIR, '.git')):
        subprocess.run(['git', 'init', '-b', 'main'], cwd=LIVE_DIR, check=True)
        subprocess.run(['git', 'remote', 'add', 'origin', REPO_URL], cwd=LIVE_DIR, check=True)
    subprocess.run(['git', 'config', 'user.name', 'Minuel'], cwd=LIVE_DIR, check=True)
    subprocess.run(['git', 'config', 'user.email', 'minuelkaso@gmail.com'], cwd=LIVE_DIR, check=True)
    for item in os.listdir(LIVE_DIR):
        if item == '.git':
            continue
        p = os.path.join(LIVE_DIR, item)
        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    os.makedirs(os.path.join(LIVE_DIR, 'data'), exist_ok=True)
    if os.path.isdir(UPD_DIR):
        for item in os.listdir(UPD_DIR):
            s = os.path.join(UPD_DIR, item)
            d = os.path.join(LIVE_DIR, item)
            shutil.copytree(s, d, dirs_exist_ok=True) if os.path.isdir(s) else shutil.copy2(s, d)
    shutil.copy2(IMAZHET_JSON, os.path.join(LIVE_DIR, 'data', 'imazhet.json'))
    shutil.copy2(os.path.join(ROOT, 'data', 'imazhet.js'), os.path.join(LIVE_DIR, 'data', 'imazhet.js'))
    shutil.copytree(IMG_DIR, os.path.join(LIVE_DIR, 'img'), dirs_exist_ok=True)
    hdr = '/update.json\n  Cache-Control: no-cache\n  Access-Control-Allow-Origin: *\n/data/imazhet.json\n  Cache-Control: no-cache\n  Access-Control-Allow-Origin: *\n/data/imazhet.js\n  Cache-Control: no-cache\n  Access-Control-Allow-Origin: *\n/img/*\n  Access-Control-Allow-Origin: *\n'
    open(os.path.join(LIVE_DIR, '_headers'), 'w', encoding='utf-8').write(hdr)
    subprocess.run(['git', 'add', '-A'], cwd=LIVE_DIR, check=True)
    st = subprocess.check_output(['git', 'status', '--porcelain'], cwd=LIVE_DIR).decode('utf-8').strip()
    if st:
        subprocess.run(['git', 'commit', '-m', 'Perditesim automatik'], cwd=LIVE_DIR, check=True)
    print('Po ngarkohet ne GitHub (private)...')
    subprocess.run(['git', 'push', '-u', 'origin', 'main'], cwd=LIVE_DIR, check=True)
    print('SUKSES! U ngarkua ne GitHub Private.')
if __name__ == '__main__':
    conv, add, rem = sync_images()
    deploy_github() if (conv or add or rem or ('--force' in sys.argv)) else print('Asnje ndryshim i ri.')
