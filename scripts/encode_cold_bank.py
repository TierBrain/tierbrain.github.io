#!/usr/bin/env python3
"""Build coldest-bank.js from scripts/coldest-bank-source.js.

The served bank is encoded so the answers and their temperatures are not sitting in plain
text for anyone who opens the file. It is a deterrent, not a secret: the game has to decode
it in the browser to play. Run after any edit to the source:  python3 scripts/encode_cold_bank.py
Needs Node.js. scripts/ is not published to the live site."""
import base64
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'scripts' / 'coldest-bank-source.js'
OUT = ROOT / 'coldest-bank.js'
SEED = 20261208


def stream(n, x=SEED):
    for _ in range(n):
        x = (x * 1103515245 + 12345) & 0x7fffffff
        yield (x >> 16) & 255


def encode(data: bytes) -> str:
    return base64.b64encode(bytes(b ^ k for b, k in zip(data, stream(len(data))))).decode()


def main():
    js = "global.window={};require(%s);process.stdout.write(JSON.stringify(window.COLD_BANK));" % json.dumps(str(SOURCE))
    bank = subprocess.run(['node', '-e', js], check=True, capture_output=True, text=True).stdout
    data = encode(bank.encode('utf-8'))
    OUT.write_text(
        "/* Coldest Answer question bank, encoded so the answers are not in plain text.\n"
        "   Readable source: scripts/coldest-bank-source.js. Rebuild with: python3 scripts/encode_cold_bank.py */\n"
        "(function(){'use strict';var D='" + data + "';\n"
        "var b=atob(D),n=b.length,u=new Uint8Array(n),x=" + str(SEED) + ";\n"
        "for(var i=0;i<n;i++){x=(Math.imul(x,1103515245)+12345)&0x7fffffff;u[i]=b.charCodeAt(i)^((x>>>16)&255);}\n"
        "window.COLD_BANK=JSON.parse(new TextDecoder().decode(u));})();\n", encoding='utf-8')
    print('wrote', OUT.relative_to(ROOT), len(json.loads(bank)), 'questions')


if __name__ == '__main__':
    main()
