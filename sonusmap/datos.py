"""Lectura y preparación deterministas del archivo de Maharshi Pandya."""
import hashlib
from pathlib import Path

import pandas as pd

BASE = ["danceability", "energy", "tempo", "acousticness", "instrumentalness", "valence"]
POC = ["danceability", "energy", "loudness", "speechiness", "acousticness",
       "instrumentalness", "liveness", "valence", "tempo"]
FIRMA = "b202fa49909b2d5cef71a04b1d21243cfeb36414535f2ca9272aa646721177bd"


def leer(path="dataset.csv"):
    archivo = Path(path)
    if hashlib.sha256(archivo.read_bytes()).hexdigest() != FIRMA:
        raise ValueError("El CSV difiere de la versión auditada. Revisa el README.")
    return pd.read_csv(archivo, index_col=0, keep_default_na=False, na_values=[""])


def preparar(df):
    validas = df.dropna().query("duration_ms > 0 and tempo > 0").copy()
    por_id = validas.groupby("track_id", sort=False)
    if por_id[POC + ["artists", "album_name", "track_name"]].nunique().max().max() > 1:
        raise ValueError("Hay conflictos de audio o identidad para un mismo ID")
    canciones = validas.drop_duplicates("track_id").set_index("track_id").copy()
    canciones["popularity"] = por_id.popularity.median()
    relaciones = validas.drop_duplicates(["track_id", "track_genre"])
    canciones["track_genre"] = relaciones.groupby("track_id").track_genre.agg("|".join)
    canciones["principal"] = canciones.artists.str.split(";").str[0].str.strip()
    return canciones
