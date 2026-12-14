import gzip
import json
import unittest
from pathlib import Path

import numpy as np
from sklearn.preprocessing import StandardScaler

from sonusmap.albumes import dispersion
from sonusmap.datos import BASE, POC, leer, preparar
from sonusmap.modelos import muestrear


def cargar(nombre):
    with gzip.open(Path("build") / f"{nombre}.json.gz") as f:
        return json.load(f)


class TestPipeline(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = leer()
        cls.df = preparar(cls.raw)

    def test_relaciones(self):
        self.assertEqual(len(self.df), 89583)
        self.assertTrue(self.df.index.is_unique)
        validas = self.raw[self.raw.track_id.isin(self.df.index)]
        generos = validas.groupby("track_id").track_genre.agg(set)
        self.assertEqual(self.df.track_genre.str.split("|", regex=False).map(set).to_dict(),
                         generos.to_dict())
        self.assertEqual(len(validas.drop_duplicates(["track_id", "album_name"])), len(self.df))

    def test_modelos(self):
        modelos = cargar("modelos")
        self.assertEqual(len(modelos), 20)
        for m in modelos:
            d = cargar(m["id"])
            self.assertEqual(d["meta"], m)
            self.assertIn(m["features"], [POC, BASE])
            self.assertEqual(len(d["labels"]), m["count"])
            self.assertEqual(len(d["clusters"]), m["k"])
            self.assertEqual(np.bincount(d["labels"]).tolist(),
                             [c["count"] for c in d["clusters"]])
        for nombre, n in [("6", 89583), ("9", 89583), ("6f", 88731)]:
            self.assertEqual(np.shape(cargar("pca"+nombre)), (n, 3))
        self.assertTrue(muestrear(self.df[self.df.speechiness < .7]).isin(self.df.index).all())

    def test_album(self):
        albumes = self.df.groupby(["principal", "album_name"], sort=False).ngroup()
        stats = cargar("album6")
        mascara = self.df.album_name.eq("Aquamosh")
        dist, mediana, percentil = stats[str(albumes[mascara].iloc[0])]
        x = StandardScaler().fit_transform(self.df[BASE])
        self.assertAlmostEqual(dist, dispersion(x[mascara][None, :, :])[0])
        self.assertLess(dist, mediana)
        self.assertAlmostEqual(percentil, 4.4)
        chico = albumes[self.df.album_name.eq("Random Access Memories")].iloc[0]
        self.assertEqual(stats[str(chico)][1:], [None, None])

    def test_sensibilidad(self):
        sens = json.loads(Path("resultados/sensibilidad.json").read_text())
        modelos = {m["id"]: m for m in cargar("modelos")}
        for espacio in ("6", "9"):
            rango, nula = sens["rango"][espacio], sens["nula"][espacio]
            self.assertEqual([r["k"] for r in rango], list(range(2, 9)))
            for r, maximo in zip(rango, nula["maximo"]):
                self.assertGreater(r["silhouette"], maximo)
                if r["k"] >= 4:
                    self.assertAlmostEqual(
                        r["silhouette"], modelos[f"km{espacio}{r['k']}"]["silhouette"])
        exceso = [r["silhouette"] - m for r, m in zip(sens["rango"]["6"], sens["nula"]["6"]["media"])]
        self.assertEqual(int(np.argmax(exceso)) + 2, 5)
        self.assertTrue(all(m["converged"] for m in sens["mezcla"]))
        self.assertEqual(len(sens["escalas"]), 2)
