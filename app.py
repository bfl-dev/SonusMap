"""Servidor local de solo lectura para la interfaz y los resultados comprimidos."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory="web", **kwargs)

    def send_head(self):
        path = urlsplit(self.path).path
        if path.endswith(".json") and path[1:-5].isalnum():
            archivo = Path("build") / (path[1:] + ".gz")
            if archivo.is_file():
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Encoding", "gzip")
                self.send_header("Content-Length", str(archivo.stat().st_size))
                self.end_headers()
                return archivo.open("rb")
        return super().send_head()


if __name__ == "__main__":
    if not Path("build/album6f.json.gz").exists():
        raise SystemExit("Ejecuta primero python pipeline.py")
    if not Path("build/catalogo.json.gz").exists():
        if not Path("dataset.csv").exists():
            raise SystemExit("Falta dataset.csv en la raíz. Consulta el README.")
        from sonusmap.datos import leer, preparar
        from sonusmap.modelos import catalogo
        catalogo(preparar(leer()))
    with ThreadingHTTPServer(("127.0.0.1", 8000), Handler) as server:
        print("SonusMap en http://127.0.0.1:8000", flush=True)
        server.serve_forever()
