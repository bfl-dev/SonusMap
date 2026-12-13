"""Ejecuta las etapas en orden y detiene la ejecución ante cualquier error."""
import subprocess
import sys

for etapa in ("modelos", "albumes", "validar"):
    print(f"Ejecutando {etapa}…", flush=True)
    subprocess.run([sys.executable, "-m", f"sonusmap.{etapa}"], check=True)
