"""Run with work/qgis/.venv/Scripts/python.exe. Only loopback ping and CRS conversion."""
import asyncio
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys


workspace = Path(__file__).resolve().parents[3] / "work"
profile = workspace / "qgis-profile"
plugins = profile / "python" / "plugins"
runtime = workspace / "qgis-desktop"
server = workspace / "qgis" / ".venv" / "Scripts" / "qgis-mcp-server.exe"


def plugin():
    dlls = os.add_dll_directory(str(runtime / "Library" / "bin"))
    sys.path.append(str(runtime / "site-packages"))
    from qgis.core import QgsApplication, Qgis
    app = QgsApplication([], False, str(profile))
    app.initQgis()
    sys.path.insert(0, str(plugins))
    from qgis_mcp_plugin.server import QgisMCPServer
    api = QgisMCPServer(host="127.0.0.1", port=int(os.environ["QGIS_MCP_PORT"]))
    if not api.start():
        raise RuntimeError(api.start_error)
    print(Qgis.QGIS_VERSION, flush=True)
    from qgis.PyQt.QtCore import QTimer
    marker = profile / ("end-" + os.environ["QGIS_MCP_PORT"])
    timer = QTimer()
    timer.timeout.connect(lambda: app.quit() if marker.exists() else None)
    timer.start(200)
    QTimer.singleShot(3600000 if "--stdio" in sys.argv else 45000, app.quit)
    app.exec_()
    api.stop()
    app.exitQgis()
    marker.unlink(missing_ok=True)


async def verify(env):
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client
    params = StdioServerParameters(command=str(server), env=env)
    async with stdio_client(params) as streams, ClientSession(*streams) as session:
        await session.initialize()
        async def call(tool, **params):
            result = await session.call_tool(tool, params)
            if result.isError:
                raise RuntimeError(result.content[0].text)
            return result.structuredContent or json.loads(result.content[0].text)
        print(await call("ping"))
        address = dict(x=14.5495, y=53.4520)
        projected = await call("transform_coordinates", source_crs="EPSG:4326",
                               target_crs="EPSG:2180", point=address)
        print(projected)
        p = projected["point"]
        # Approximate design envelope, 22 x 34 m, assuming grid south = +Z.
        corners = [dict(x=p["x"]+x, y=p["y"]-z) for x,z in
                   [(0,0), (-11,13), (11,13), (11,47), (-11,47)]]
        restored = await call("transform_coordinates", source_crs="EPSG:2180",
                              target_crs="EPSG:4326", points=corners)
        print(restored)
        assert all(abs(restored["points"][0][k]-address[k]) < 1e-6 for k in address)


def main():
    from qgis_mcp.protocol import READ_ONLY_COMMANDS
    deny = (READ_ONLY_COMMANDS | {"batch"}) - {"ping", "transform_coordinates"}
    port = str(20000 + secrets.randbelow(20000))
    env = dict(os.environ, QGIS_MCP_MODE="restricted", QGIS_MCP_HOST="127.0.0.1", QGIS_MCP_PORT=port,
               QGIS_MCP_TOKEN=secrets.token_urlsafe(32), QGIS_MCP_DENY=",".join(sorted(deny)),
               QGIS_MCP_LOG_FILE=str(profile / "mcp.log"))
    qt = runtime / "Library"
    child_env = dict(env, QGIS_PREFIX_PATH=qt.as_posix(), QT_QPA_PLATFORM="offscreen",
                     PYTHONPATH=str(qt / "python"),
                     PATH=str(qt / "bin")+";"+str(runtime)+";"+os.environ["PATH"],
                     QT_PLUGIN_PATH=str(qt / "plugins")+";"+str(qt / "qtplugins"),
                     PROJ_DATA=str(qt / "share" / "proj"), GDAL_DATA=str(qt / "share" / "gdal"))
    with subprocess.Popen([str(runtime / "python.exe"), __file__, "--plugin", *sys.argv[1:]],
                          env=child_env, stdout=subprocess.PIPE, text=True) as proc:
        version = proc.stdout.readline()
        if not version:
            raise RuntimeError(f"PyQGIS failed to start, exit {proc.wait()}")
        print("QGIS", version.strip(), file=sys.stderr)
        try:
            if "--stdio" in sys.argv:
                subprocess.run([str(server)], env=env, check=True)
            else:
                asyncio.run(verify(env))
        finally:
            (profile / ("end-" + port)).touch()
            proc.wait(timeout=50)


if __name__ == "__main__":
    plugin() if "--plugin" in sys.argv else main()
