#!/usr/bin/env python3
"""Ставит номер версии в index.html: <meta name="app-build" content="6">.

Номер — целое число: на единицу больше, чем у версии на сайте (index.html в ветке main).
Если страница не отличается от той, что на сайте, номер остаётся прежним, поэтому приложения
у пользователей зря не перезагружаются. Сколько раз ни запускай — на одну ветку один номер.
Перед запуском нужна свежая main: git fetch origin main.

Запуск:  python3 tools/stamp.py            — поставить номер
         python3 tools/stamp.py --check    — только проверить (код выхода 1, если номер не тот)
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
META = re.compile(r'<meta name="app-build" content="([^"]*)">')
HEAD_LIMIT = 2048  # номер должен быть в начале файла: приложение скачивает только первые 4 КБ
FIRST = 6          # до 6-й версии вместо номера была дата сборки


def site_page():
    for ref in ('origin/main', 'main'):
        r = subprocess.run(['git', '-C', str(ROOT), 'show', f'{ref}:index.html'], capture_output=True)
        if r.returncode == 0:
            return r.stdout.decode('utf-8')
    return None


def main() -> int:
    path = ROOT / 'index.html'
    text = path.read_text(encoding='utf-8')
    found = list(META.finditer(text))
    if len(found) != 1:
        print(f'index.html: нужна ровно одна метка <meta name="app-build" content="…">, найдено {len(found)}')
        return 2
    m = found[0]
    if m.start() > HEAD_LIMIT:
        print(f'index.html: метка должна стоять в начале файла, сейчас она на {m.start()}-м символе')
        return 2
    site = site_page()
    base = META.search(site) if site else None
    if not base:
        print('Не нашёл index.html в ветке main — выполните git fetch origin main')
        return 2

    old = m.group(1)
    if not base.group(1).isdigit():
        new = str(FIRST)
    elif META.sub('', site) == META.sub('', text):
        new = base.group(1)
    else:
        new = str(int(base.group(1)) + 1)

    if old == new:
        print(f'index.html: версия {new}')
        return 0
    if '--check' in sys.argv:
        print(f'index.html: стоит «{old}», а нужна версия {new} — запустите python3 tools/stamp.py')
        return 1
    path.write_text(text[:m.start(1)] + new + text[m.end(1):], encoding='utf-8')
    print(f'index.html: версия {old} → {new}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
