"""Décode les scènes pour tests/image.js (Node ne lit pas le JPEG)."""
import cv2, struct, json, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scenes')
for s in json.load(open(f'{D}/liste.json')):
    i = cv2.cvtColor(cv2.imread(f"{D}/{s['i']}.jpg"), cv2.COLOR_BGR2RGBA); open(f"{D}/{s['i']}.rgba", 'wb').write(struct.pack('<II', i.shape[1], i.shape[0]) + i.tobytes())
