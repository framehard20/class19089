# Escenas 3D

Las imágenes de `public/3d` salen de aquí, con Blender (`pip install bpy pillow`, y `ffmpeg` para el bucle).

```bash
cd escenas
python3 portada.py lo          # prueba rápida; con `hi`, la imagen final
python3 portada.py anim 0 49 1 # medio bucle; la otra mitad es la misma al revés
python3 publicar.py            # pasa la portada a public/3d
```

El resto de escenas son bucles de Yiltec, el robot: `monedas`, `precio`, `animados`, `codigo`, `edicion`, `webs`,
`metricas` y `carrera`. Con `monedas`, por ejemplo:

```bash
python3 animar.py monedas 0,60,120 12 salida/prueba .4  # unos fotogramas sueltos, a baja calidad
python3 animar.py monedas fondo 0 salida/fondo_monedas  # la parte que no se mueve
python3 animar.py monedas all 16 salida/anim_monedas    # todos los fotogramas (media hora con 4 núcleos)
# las cinco materias (codigo, edicion, webs, metricas, carrera) van a más tamaño: `fondo 0 … 1.6` y `all 28 … 1.6`, sin cartel
python3 animar.py monedas cartel 96 salida/cartel_monedas 1.6  # la imagen fija
python3 bucles.py monedas      # crea el .mp4 y el .webp en public/3d
```

La portada, `monedas`, `precio` y `animados` llevan ahora a Mario junto a Yiltec y no salen de estos scripts: si se lanza `publicar.py` o `bucles.py` con esos nombres, se pierde la versión nueva.

El logo sale de `logo.py`: el letrero encendido, solo con los ojos o apagado, y la foto de perfil.

```bash
python3 logo.py letrero salida/letrero.png 1920 1080 40 on   # on, ojos u off
python3 logo.py perfil salida/perfil.png 1080 1080 48
```

Yiltec con fondo transparente, para montarlo sobre un vídeo: `quieto`, `saluda`, `celebra`, `salta` y `camina`.

```bash
python3 transparente.py saluda salida/saluda all 1080 1350 48  # PNG con alfa a 30 fps, en bucle
python3 transparente.py modelo salida/modelo                   # yiltec.blend y yiltec.glb
```

El personaje está en `character()`, en `kit.py`. `yiltec.py` le pone brazos y piernas que se mueven. Los resultados quedan en `salida/`, que no se sube al repositorio.
