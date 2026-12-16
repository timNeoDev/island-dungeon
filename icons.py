# Рисует иконки без сторонних библиотек: остров на воде и вход в подземелье.
import struct, zlib
def png(path, n):
    rows = bytearray()
    for y in range(n):
        rows.append(0)
        for x in range(n):
            u, v = x / n, y / n
            c = (15, 31, 46)
            if v > .62: c = (35, 108, 150)
            if ((u-.5)/.38)**2 + ((v-.66)/.17)**2 <= 1: c = (222, 184, 110)
            if ((u-.5)/.33)**2 + ((v-.62)/.14)**2 <= 1: c = (72, 160, 90)
            if ((u-.5)/.11)**2 + ((v-.62)/.08)**2 <= 1: c = (20, 16, 24)
            if (u-.7)**2 + (v-.24)**2 <= .09**2: c = (245, 196, 80)
            rows.extend(c)
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(rows), 9)) + chunk(b'IEND', b''))
for n in (180, 512): png(f'icon-{n}.png', n)
