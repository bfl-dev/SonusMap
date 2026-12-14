"""Dispersión de las pistas observadas y referencia Monte Carlo por tamaño."""
import joblib
import numpy as np
from threadpoolctl import threadpool_limits

from .datos import BASE, POC, leer, preparar
from .modelos import OUT, guardar

REPETICIONES = 500
SEMILLA = 2026


def dispersion(grupos):
    centros = grupos.mean(axis=1, keepdims=True)
    return np.linalg.norm(grupos - centros, axis=2).mean(axis=1)


def evaluar(df, variables, nombre):
    scaler, _, _ = joblib.load(OUT / f"{nombre}.joblib")
    x = scaler.transform(df[variables])
    indices = df.groupby("album").indices
    tamanos = df.groupby("album").size()
    salida = {}
    for n, ids in tamanos.groupby(tamanos):
        filas = [indices[i] for i in ids.index]
        distancias = dispersion(x[filas])
        mediana = percentiles = None
        if n >= 3:
            rng = np.random.default_rng(SEMILLA + int(n))
            muestras = [rng.choice(len(x), n, replace=False) for _ in range(REPETICIONES)]
            control = np.sort(dispersion(x[muestras]))
            mediana = float(np.median(control))
            percentiles = np.searchsorted(control, distancias, side="right") * 100 / REPETICIONES
        for j, i in enumerate(ids.index):
            salida[int(i)] = [float(distancias[j]), mediana,
                              float(percentiles[j]) if n >= 3 else None]
    return salida


def generar(df):
    df = df.assign(album=df.groupby(["principal", "album_name"], sort=False).ngroup())
    for nombre, variables in [("km95", POC), ("km65", BASE), ("km65f", BASE)]:
        tabla = df[df.speechiness < .7] if nombre.endswith("f") else df
        datos = evaluar(tabla, variables, nombre)
        guardar("album" + str(len(variables)) + ("f" if nombre.endswith("f") else ""), datos)
        print(nombre, len(datos), flush=True)


if __name__ == "__main__":
    with threadpool_limits(1):
        generar(preparar(leer()))
