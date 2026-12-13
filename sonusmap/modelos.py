"""Entrenamiento en z-scores, proyección posterior y exportación local."""
import gzip
import json
from pathlib import Path

import joblib
import numpy as np
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score, davies_bouldin_score
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits

from .datos import leer, preparar, POC

OUT = Path("build")
SEED = 42


def guardar(nombre, datos):
    with gzip.GzipFile(OUT / (nombre + ".json.gz"), "wb", compresslevel=3, mtime=0) as f:
        f.write(json.dumps(datos, ensure_ascii=False, separators=(",", ":"),
                           allow_nan=False).encode())


def catalogo(df):
    OUT.mkdir(exist_ok=True)
    album = df.groupby(["principal", "album_name"], sort=False).ngroup()
    columnas = ["track_name", "artists", "album_name", "track_genre", "popularity", "mode"]
    tabla = df[columnas + POC].assign(album=album)
    guardar("catalogo", list(tabla.itertuples(name=None)))


def perfiles(df, x, labels):
    grupos = []
    for i in range(int(labels.max()) + 1):
        ix = np.flatnonzero(labels == i)
        g = df.iloc[ix]
        dist = np.linalg.norm(x[ix] - x[ix].mean(axis=0), axis=1)
        generos = g.track_genre.str.split("|", regex=False).explode().value_counts()
        grupos.append(dict(id=i, count=len(g), means=g[POC].mean().round(4).tolist(),
                           popularity=round(float(g.popularity.mean()), 1),
                           genres=list(generos.head(6).items()),
                           representatives=g.index[dist.argsort()[:4]].tolist()))
    return grupos


def entrenar(x, k, seed=SEED):
    return KMeans(k, n_init=10, random_state=seed).fit(x)


def exportar(df, variables, k, nombre):
    scaler = StandardScaler()
    x = scaler.fit_transform(df[variables])
    model = entrenar(x, k)
    y = model.predict(x)
    muestra = np.random.default_rng(SEED).choice(len(x), 3000, replace=False)
    sil = silhouette_score(x[muestra], y[muestra])
    pca = PCA(n_components=3, svd_solver="full").fit(x)
    meta = dict(k=k, features=variables, pcaExplained=pca.explained_variance_ratio_.tolist(),
                silhouette=float(sil), db=float(davies_bouldin_score(x, y)),
                seed=SEED, algo="K-Means", count=len(df))
    guardar(nombre, dict(meta=meta, clusters=perfiles(df, x, y), labels=y.tolist(),
                         positions=pca.transform(x).round(5).tolist()))
    joblib.dump((scaler, model, pca), OUT / f"{nombre}.joblib")
    print(nombre, meta)


if __name__ == "__main__":
    with threadpool_limits(1):
        df = preparar(leer())
        catalogo(df)
        exportar(df, POC, 6, "base")
