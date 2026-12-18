"""Kafle bez szwu do modelu 3D (fotel, sofa, roleta) z próbek wzorzystych.

Zdjęcia od producentów nie są raportami: model powtarza je co ok. 55 cm,
więc na każdej krawędzi kafla widać szew, a cień fałdy powtarza się jak
plama. Skrypt robi z każdej próbki kafel, który się powtarza bez szwu:

1. wyrównuje światło (dzieli przez szeroko rozmytą jasność),
2. przycina do pełnej liczby powtórzeń, gdy wzór jest okresowy (pasy, kraty),
3. przesuwa kafel o pół (o pełne powtórzenia) i łączy krawędzie miękką maską.

Duże kraty z niewiele ponad jednym powtórzeniem na zdjęciu (LUSTRA) dostają
kafel z odbić lustrzanych. Kraty sfotografowane w fałdach (KRATY) nie dają się wyprostować, więc ich
kafel jest rysowany z kolorów zdjęcia: krata dwóch nitek, z ziarnem lnu.
Zdjęcie w wzorniku zostaje zdjęciem producenta; kafel służy tylko modelowi.

Uruchomienie (z katalogu repozytorium):
    python3 scripts/kafle.py
Pisze assets/img/kafle/<nazwa>.webp dla każdej próbki z PROBKI.
Wymaga numpy, scipy i Pillow.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

IMG = Path('assets/img')
OUT = IMG / 'kafle'

# próbki, które dostają kafel (wzorzyste od producentów i trzy zastępcze bez raportu)
PROBKI = [
    'artemis', 'artists', 'balvenie-foss', 'balvenie-ochre', 'balvenie-russet', 'balvenie-seagrass',
    'balvenie-sky', 'flame', 'flori', 'glencoe', 'lola', 'lola-crystal', 'lola-denim', 'lola-red',
    'lola-straw', 'mabel', 'moons-aysgarth', 'moons-barden', 'moons-barden-limestone',
    'moons-barden-millstone', 'moons-barony-rose', 'moons-bibury', 'moons-bibury-heather',
    'moons-bibury-lichen', 'moons-bibury-natural', 'ollaberry', 'york-stripe', 'york-stripe-039',
    'york-stripe-064', 'york-stripe-173', 'york-stripe-334', 'york-stripe-336', 'york-stripe-338',
    'krata-zielona', 'len-pasy', 'pawie',
]
# kraty w fałdach: nazwa -> liczba kratek (jasna + ciemna) na kafel
KRATY = {'danube': 8}
# duże kraty, których na zdjęciu mieści się niewiele ponad jedno powtórzenie:
# kafel z odbić lustrzanych (krata jest symetryczna, więc odbicie jej nie zmienia)
LUSTRA = {'moons-aysgarth'}


def zrodlo(nazwa):
    for ext in ('.webp', '.jpg'):
        p = IMG / f'tkanina-{nazwa}{ext}'
        if p.exists():
            return p
    raise FileNotFoundError(nazwa)


def wczytaj(p):
    return np.asarray(Image.open(p).convert('RGB'), float) / 255


def wyrownaj_swiatlo(im):
    lum = im.mean(2)
    tlo = gaussian_filter(lum, min(im.shape[:2]) / 7, mode='reflect')
    return np.clip(im * (lum.mean() / np.maximum(tlo, 1e-3))[..., None], 0, 1)


def okres(profil, prog=.6, najmniej=6):
    """Pierwszy wyraźny szczyt autokorelacji (okres wzoru w pikselach) albo 0."""
    p = profil - profil.mean()
    if p.std() < 1e-6:
        return 0
    n = len(p)
    ac = np.correlate(p, p, 'full')[n - 1:] / (p.var() * np.arange(n, 0, -1))
    for k in range(najmniej, n // 2 + 1):
        if ac[k] > ac[k - 1] and ac[k] >= ac[k + 1] and ac[k] > prog:
            return k
    return 0


def kafel_ze_zdjecia(im):
    im = wyrownaj_swiatlo(im)
    h, w, _ = im.shape
    lum = gaussian_filter(im.mean(2), 1)
    px, py = okres(lum.mean(0)), okres(lum.mean(1))
    cw = (w // px) * px if px else w
    ch = (h // py) * py if py else h
    x0, y0 = (w - cw) // 2, (h - ch) // 2
    im = im[y0:y0 + ch, x0:x0 + cw]
    h, w = ch, cw
    rx = (round(w / 2 / px) * px if px else w // 2) % w
    ry = (round(h / 2 / py) * py if py else h // 2) % h
    przes = np.roll(np.roll(im, ry, 0), rx, 1)
    wx = 1 - np.abs(np.linspace(-1, 1, w))
    wy = 1 - np.abs(np.linspace(-1, 1, h))
    maska = np.clip(np.minimum(wy[:, None], wx[None, :]) * 3, 0, 1)[..., None]
    return im * maska + przes * (1 - maska)


def kafel_lustrzany(im):
    im = wyrownaj_swiatlo(im)
    gora = np.concatenate([im, im[:, ::-1]], 1)
    return np.concatenate([gora, gora[::-1]], 0)


def krata(im, kratek, rozmiar=512, ziarno=.05, seed=1):
    """Krata dwóch nitek w kolorach zdjęcia: jasna, pośrednia i ciemna kratka."""
    piks = im.reshape(-1, 3)
    lum = piks.mean(1)
    # nitki rozróżnia barwa, nie jasność (fałdy zmieniają jasność): ciemna nitka
    # to piksele najdalsze od barwy jasnej, jasna to najcieplejsze z jasnych
    srednie = (lum > np.percentile(lum, 10)) & (lum < np.percentile(lum, 97))
    cieplo = piks[:, 0] - piks[:, 2]
    jasne = srednie & (lum >= np.median(lum))
    jasny = piks[jasne & (cieplo >= np.percentile(cieplo[jasne], 80))].mean(0)
    ciemny = piks[srednie & (cieplo <= np.percentile(cieplo[srednie], 15))].mean(0)
    srodek = (ciemny + jasny) / 2
    k = rozmiar // kratek
    paski = (np.arange(rozmiar) // k) % 2          # 0 jasna nitka, 1 ciemna
    a, b = paski[None, :], paski[:, None]
    out = np.where((a + b)[..., None] == 0, jasny, np.where((a + b)[..., None] == 2, ciemny, srodek))
    rng = np.random.default_rng(seed)
    # ziarno lnu: nitki osnowy i wątku o lekko różnej grubości, z kafla bez szwu
    osnowa = gaussian_filter(rng.standard_normal(rozmiar), .8, mode='wrap')[None, :]
    watek = gaussian_filter(rng.standard_normal(rozmiar), .8, mode='wrap')[:, None]
    drobne = gaussian_filter(rng.standard_normal((rozmiar, rozmiar)), .6, mode='wrap')
    out = out * (1 + ziarno * (osnowa + watek) / 2 + ziarno * .6 * drobne)[..., None]
    return np.clip(out, 0, 1)


def zapisz(arr, p, rozmiar=512):
    im = Image.fromarray((arr * 255).round().astype(np.uint8))
    # model powtarza kafel jako kwadrat, więc zapisujemy kwadrat
    im.resize((rozmiar, rozmiar), Image.LANCZOS).save(p, quality=88)


def main():
    OUT.mkdir(exist_ok=True)
    for n in PROBKI:
        f = kafel_lustrzany if n in LUSTRA else kafel_ze_zdjecia
        zapisz(f(wczytaj(zrodlo(n))), OUT / f'{n}.webp')
    for n, kratek in KRATY.items():
        zapisz(krata(wczytaj(zrodlo(n)), kratek), OUT / f'{n}.webp')
    print(len(PROBKI) + len(KRATY), 'kafli w', OUT)


if __name__ == '__main__':
    main()
