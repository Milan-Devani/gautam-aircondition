# Showroom assets

The showroom GLB is an original Blender reconstruction in metres. `scripts/build-showroom.py` generates the storefront, reception, furniture, plants, display bays and product geometry. It bakes ambient occlusion into the static vertex colors and exports Draco-compressed meshes grouped by material and showroom bay. `DoorLeft`, `DoorRight` and the showroom floor keep their own meshes for the sliding-door animation and planar reflection.

Run `blender -b --python scripts/build-showroom.py` from the repository. Set `GAUTAM_SHOWROOM_GLB` to export to an alternate path. The React Three Fiber scene mounts the interactive split AC at its display bay and keeps it in the same world as the storefront throughout the tour.

All runtime assets are served from this repository. The scans and environments below are CC0. [Poly Haven license](https://polyhaven.com/license)

| Local asset | Use | Source |
| --- | --- | --- |
| `marble-{color,normal,arm}.ktx2` | Polished stone showroom tiles with 2K albedo, surface normals and packed occlusion and roughness | [Marble 01](https://polyhaven.com/a/marble_01) |
| `pavement-{color,normal}.ktx2` | Exterior concrete pavers | [Concrete Tiles 02](https://polyhaven.com/a/concrete_tiles_02) |
| `plaster-{color,normal}.ktx2` | Microtexture for the facade cladding, interior plaster and graphite display walls | [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) |
| `walnut-{color,normal,arm}.ktx2` | Reception slats and woodwork with 2K albedo | [Walnut Veneer](https://polyhaven.com/a/walnut_veneer) |
| `wool-{color,normal}.ktx2` | Woven lounge upholstery | [Poly Wool Herringbone](https://polyhaven.com/a/poly_wool_herringbone) |
| `studio.hdr` | Indirect image-based lighting | [Poly Haven Studio](https://polyhaven.com/a/poly_haven_studio) |
| `street.hdr` | View-dependent trees and sky in the storefront glazing | [Urban Street 01](https://polyhaven.com/a/urban_street_01) |

The locally hosted Draco and Basis decoders are copied from the installed Three.js distribution. [Three.js](https://github.com/mrdoob/three.js) · [Draco](https://github.com/google/draco) · [Basis Universal](https://github.com/BinomialLLC/basis_universal)

The reconstruction uses dimensions estimated from the references. A showroom survey or CAD plans, photos of the exact finishes, and a street panorama captured at the Gautam storefront would improve fidelity to the real location. The plants and furniture use authored geometry, with scanned upholstery on the seats.

For model-specific product fidelity, replace the cassette bezel and filter grille, ducted chassis and discharge grille, tower cabinet, wall-display split shells, and outdoor condensers with supplied manufacturer CAD or licensed product scans. The featured split also needs a model-specific service-panel, louver, filter, coil and blower assembly with separate meshes for each moving part. `lg-cabinet.svg` adapts the site's existing LG asset for the featured cabinet as shown in the recording. Exact make, model and dimensions require manufacturer references.
