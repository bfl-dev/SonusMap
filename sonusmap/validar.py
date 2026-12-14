"""Sensibilidad a inicialización, submuestreo y reducción a 3D."""
import json

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import adjusted_rand_score
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits

from .datos import BASE, POC, preparar, leer
from .modelos import entrenar, OUT, RESULTADOS, SEED, muestrear


def vecinos(x):
    return NearestNeighbors(n_neighbors=15).fit(x).kneighbors(return_distance=False)


def proyeccion(df):
    from umap import UMAP

    scaler, _, pca = joblib.load(OUT / "km65.joblib")
    muestra = df.loc[muestrear(df)]
    x = scaler.transform(muestra[BASE])
    originales = vecinos(x)
    umap = UMAP(n_components=3, n_neighbors=15, min_dist=.1, n_epochs=300,
                random_state=SEED, n_jobs=1, compatibility_layout=True)
    resultado = {}
    coords = []
    for nombre, mapa in [("PCA", pca.transform(x)), ("UMAP", umap.fit_transform(x))]:
        encontrados = vecinos(mapa)
        aciertos = [len(set(a) & set(b)) / 15 for a, b in zip(originales, encontrados)]
        resultado[nombre] = float(np.mean(aciertos))
        coords.append(pd.DataFrame(mapa, index=muestra.index, columns=[
            f"{nombre}{i}" for i in range(1, 4)]))
    pd.concat(coords, axis=1).to_csv(RESULTADOS / "mapas.csv", float_format="%.7f")
    resultado["varianza"] = pca.explained_variance_ratio_.tolist()
    return resultado


def estabilidad(df):
    resultados = {}
    for nombre in ["km64", "km65", "km66", "km97", "km65f", "gm65"]:
        tabla = df[df.speechiness < .7] if nombre.endswith("f") else df
        variables = POC if nombre[2] == "9" else BASE
        scaler, modelo, _ = joblib.load(OUT / f"{nombre}.joblib")
        datos = tabla[variables]
        y = modelo.predict(scaler.transform(datos))
        aris = []
        for frac in (1., .8):
            for seed in (7, 123):
                ajuste = datos if frac == 1 else datos.sample(frac=frac, random_state=seed)
                esc = StandardScaler().fit(ajuste)
                otro = entrenar(esc.transform(ajuste), int(nombre[3]), nombre[:2], seed)
                ari = adjusted_rand_score(y, otro.predict(esc.transform(datos)))
                aris.append(float(ari))
        resultados[nombre] = aris
        print(nombre, aris, flush=True)
    return resultados


if __name__ == "__main__":
    with threadpool_limits(1):
        tabla = preparar(leer())
        evaluacion = proyeccion(tabla)
        print(evaluacion, flush=True)
        evaluacion["ari"] = estabilidad(tabla)
        (RESULTADOS / "validacion.json").write_text(json.dumps(evaluacion, indent=2))
