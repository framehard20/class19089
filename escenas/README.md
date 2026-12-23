# Escenas 3D

Las imágenes de `public/3d` salen de aquí, con Blender (`pip install bpy pillow`, y `ffmpeg` para el bucle).

```bash
cd escenas
python3 portada.py lo          # prueba rápida; con `hi`, la imagen final
python3 portada.py anim 0 49 1 # medio bucle; la otra mitad es la misma al revés
python3 escenas.py monedas hi  # también: precio, animados, codigo, edicion, webs, metricas
python3 publicar.py            # pasa todo a public/3d
```

El personaje está en `character()`, en `kit.py`. Los resultados quedan en `salida/`, que no se sube al repositorio.
