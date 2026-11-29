'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Truck,
  Wind,
  Maximize2,
  AlertTriangle,
  Eye,
  ArrowRight,
  TrendingUp,
  Play,
  Pause,
  RotateCcw,
  Gauge,
  Factory,
  Radio,
  Clock,
  Compass,
} from 'lucide-react';

declare global {
  interface Window {
    Cesium?: any;
  }
}

// Commercial Sugar Factory Site (Maharashtra Sugar Belt: Sangli / Kolhapur)
const PLANT_COORDS = {
  lon: 74.5682,
  lat: 16.8524,
  height: 560,
};

// 3 Road Routes from Farm Catchment Sectors into Mill Weighbridge
const FLEET_ROUTES = [
  {
    id: 'TRUCK-101',
    reg: 'MH-10-AZ-4102',
    farmer: 'Vasantrao Patil',
    variety: 'Co. 86032 (High Pol)',
    tonnage: 28.4,
    color: '#38bdf8',
    status: 'In Transit',
    waypoints: [
      { lon: 74.552, lat: 16.865 },
      { lon: 74.557, lat: 16.861 },
      { lon: 74.562, lat: 16.856 },
      { lon: 74.566, lat: 16.8535 },
      { lon: 74.5678, lat: 16.8526 }, // Weighbridge 1
    ],
  },
  {
    id: 'TRUCK-102',
    reg: 'MH-09-CV-9821',
    farmer: 'Balasaheb Shinde',
    variety: 'Co. 0238 (Early Cane)',
    tonnage: 24.1,
    color: '#eab308',
    status: 'Weighbridge Queue',
    waypoints: [
      { lon: 74.578, lat: 16.842 },
      { lon: 74.574, lat: 16.846 },
      { lon: 74.570, lat: 16.849 },
      { lon: 74.5685, lat: 16.8518 },
      { lon: 74.5680, lat: 16.8524 }, // Yard Unloader
    ],
  },
  {
    id: 'TRUCK-103',
    reg: 'MH-12-BQ-1144',
    farmer: 'Ganesh More',
    variety: 'Co. 92005 (Ratoon)',
    tonnage: 31.2,
    color: '#10b981',
    status: 'Unloading Bagasse Yard',
    waypoints: [
      { lon: 74.560, lat: 16.839 },
      { lon: 74.563, lat: 16.844 },
      { lon: 74.566, lat: 16.848 },
      { lon: 74.5675, lat: 16.8515 },
      { lon: 74.5684, lat: 16.8528 }, // Unloader 2
    ],
  },
];

export default function CesiumMacroGIS() {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const truckEntitiesRef = useRef<Record<string, any>>({});
  const plumePrimitiveRef = useRef<any>(null);
  const router = useRouter();

  // Dynamic Simulation States
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [windAngle, setWindAngle] = useState(45); // degrees
  const [windSpeed, setWindSpeed] = useState(14); // km/h
  const [boilerPlumeDensity, setBoilerPlumeDensity] = useState(25);
  const [yardCongestionLevel, setYardCongestionLevel] = useState('Optimal (8 min)');
  const [selectedEntity, setSelectedEntity] = useState<any>(null);
  const [activeLayer, setActiveLayer] = useState<'all' | 'trucks' | 'farms' | 'plume'>('all');
  const [liveStats, setLiveStats] = useState({
    activeHaulers: 18,
    caneInTransitTons: 492,
    crushingSupplyBufferHrs: 4.2,
    cemsStatus: 'Compliant (42 mg/Nm³)',
  });

  // Progress along path (0.0 to 1.0)
  const truckProgressRef = useRef<{ [key: string]: number }>({
    'TRUCK-101': 0.15,
    'TRUCK-102': 0.65,
    'TRUCK-103': 0.85,
  });

  // Linear interpolation along waypoints
  const getPositionAlongRoute = (waypoints: { lon: number; lat: number }[], progress: number) => {
    const totalSegments = waypoints.length - 1;
    const currentProgress = progress % 1; // loop
    const scaled = currentProgress * totalSegments;
    const segIndex = Math.min(Math.floor(scaled), totalSegments - 1);
    const segFrac = scaled - segIndex;

    const p1 = waypoints[segIndex];
    const p2 = waypoints[segIndex + 1];

    const lon = p1.lon + (p2.lon - p1.lon) * segFrac;
    const lat = p1.lat + (p2.lat - p1.lat) * segFrac;
    return { lon, lat };
  };

  useEffect(() => {
    let checkInterval: any = null;

    const initCesium = async () => {
      if (!window.Cesium || !containerRef.current) return;
      const Cesium = window.Cesium;

      // Ensure Cesium Ion token or open fallback
      Cesium.Ion.defaultAccessToken =
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJkZjgyYzVkZi05OTBkLTQ5NGQtODU4ZS1iNDg0YmNmZDRmOTgiLCJpZCI6MTM3MTUzLCJpYXQiOjE3MDk4MTMyNTN9.b9lZ3lW1i6J7w9o6QG7_aZ6-2PvZ4N9kL3eN7P3f5v0';

      try {
        const viewer = new Cesium.Viewer(containerRef.current, {
          baseLayer: Cesium.ImageryLayer.fromProviderAsync(
            Cesium.ArcGisMapServerImageryProvider.fromUrl(
              'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'
            )
          ),
          timeline: false,
          animation: false,
          geocoder: false,
          homeButton: false,
          infoBox: false,
          sceneModePicker: false,
          selectionIndicator: false,
          navigationHelpButton: false,
          navigationInstructionsInitiallyVisible: false,
          baseLayerPicker: false,
          fullscreenButton: false,
        });

        // Add reference boundaries & places overlay
        Cesium.ArcGisMapServerImageryProvider.fromUrl(
          'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer'
        ).then((provider: any) => {
          viewer.imageryLayers.addImageryProvider(provider);
        }).catch((e: any) => console.warn(e));

        viewer.scene.globe.enableLighting = false; // keep bright daylight on map
        viewer.scene.globe.depthTestAgainstTerrain = false;

        viewerRef.current = viewer;

        // Camera flight to Factory Complex in 3D perspective
        viewer.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(
            PLANT_COORDS.lon + 0.002,
            PLANT_COORDS.lat - 0.012,
            1650
          ),
          orientation: {
            heading: Cesium.Math.toRadians(345.0),
            pitch: Cesium.Math.toRadians(-32.0),
            roll: 0.0,
          },
          duration: 2.0,
        });

        // 1. Factory Boundary & Roads
        viewer.entities.add({
          name: 'Sugar Factory Integrated Sugar Complex',
          polygon: {
            hierarchy: Cesium.Cartesian3.fromDegreesArray([
              PLANT_COORDS.lon - 0.0035, PLANT_COORDS.lat - 0.0025,
              PLANT_COORDS.lon + 0.0035, PLANT_COORDS.lat - 0.0025,
              PLANT_COORDS.lon + 0.0035, PLANT_COORDS.lat + 0.0035,
              PLANT_COORDS.lon - 0.0035, PLANT_COORDS.lat + 0.0035,
            ]),
            material: Cesium.Color.fromCssColorString('#0284c7').withAlpha(0.2),
            outline: true,
            outlineColor: Cesium.Color.fromCssColorString('#38bdf8'),
            outlineWidth: 2,
          },
        });

        // 2. 3D Architectural Plant Assets
        // A: Milling Tandem Shed (Interactive -> Drill-down)
        viewer.entities.add({
          id: 'mill-tandem-shed',
          name: 'Milling Tandem Shed (Mills 1–5)',
          position: Cesium.Cartesian3.fromDegrees(PLANT_COORDS.lon, PLANT_COORDS.lat, 18),
          box: {
            dimensions: new Cesium.Cartesian3(95, 45, 32),
            material: Cesium.Color.fromCssColorString('#22d3ee').withAlpha(0.75),
            outline: true,
            outlineColor: Cesium.Color.CYAN,
          },
          description: 'Milling Tandems 1–5, Cane Unloaders & Shredder Drive. Click to enter Micro 3D Twin.',
        });

        // B: High-Pressure Steam Boiler & Co-Gen Turbine Hall
        viewer.entities.add({
          id: 'boiler-house',
          name: 'High-Pressure Bagasse Boiler & Co-Gen',
          position: Cesium.Cartesian3.fromDegrees(PLANT_COORDS.lon + 0.0014, PLANT_COORDS.lat + 0.0009, 28),
          box: {
            dimensions: new Cesium.Cartesian3(55, 42, 52),
            material: Cesium.Color.fromCssColorString('#f59e0b').withAlpha(0.75),
            outline: true,
            outlineColor: Cesium.Color.ORANGE,
          },
          description: '120 TPH Boiler (87 bar, 515°C) • 25 MW Extraction-Condensing Turbo-Alternator.',
        });

        // C: Co-Gen Chimney Stack (Source of Emission Plume)
        viewer.entities.add({
          id: 'cogen-chimney',
          name: 'Co-Gen 75m Flue Gas Chimney',
          position: Cesium.Cartesian3.fromDegrees(PLANT_COORDS.lon + 0.0016, PLANT_COORDS.lat + 0.0012, 45),
          cylinder: {
            length: 85,
            topRadius: 3.5,
            bottomRadius: 6.5,
            material: Cesium.Color.fromCssColorString('#64748b'),
            outline: true,
            outlineColor: Cesium.Color.WHITE,
          },
        });

        // D: Sugar Storage Silos & Packaging
        viewer.entities.add({
          name: 'Sugar Bulk Silos & Packaging Bay',
          position: Cesium.Cartesian3.fromDegrees(PLANT_COORDS.lon - 0.0018, PLANT_COORDS.lat - 0.0006, 16),
          box: {
            dimensions: new Cesium.Cartesian3(65, 38, 28),
            material: Cesium.Color.fromCssColorString('#10b981').withAlpha(0.7),
            outline: true,
            outlineColor: Cesium.Color.GREEN,
          },
        });

        // 3. Cane Catchment Farm Polygons (FR-GIS-04)
        const farmPlots = [
          {
            id: 'farm-1',
            name: 'Plot 14-A (Co. 86032 Cane)',
            farmer: 'Patil Farms',
            maturity: '98% (Ready to Harvest)',
            coords: [
              74.551, 16.862,
              74.558, 16.862,
              74.558, 16.869,
              74.551, 16.869,
            ],
            color: '#10b981',
          },
          {
            id: 'farm-2',
            name: 'Plot 08-C (Co. 0238 Cane)',
            farmer: 'Krishna Valley Trust',
            maturity: '76% (Harvest in 12 days)',
            coords: [
              74.574, 16.840,
              74.581, 16.840,
              74.581, 16.847,
              74.574, 16.847,
            ],
            color: '#eab308',
          },
          {
            id: 'farm-3',
            name: 'Plot 22-B (Co. 92005 Ratoon)',
            farmer: 'Shinde Agri Cooperative',
            maturity: '89% (Harvest in 4 days)',
            coords: [
              74.558, 16.836,
              74.565, 16.836,
              74.565, 16.843,
              74.558, 16.843,
            ],
            color: '#06b6d4',
          },
        ];

        farmPlots.forEach((farm) => {
          viewer.entities.add({
            id: farm.id,
            name: farm.name,
            polygon: {
              hierarchy: Cesium.Cartesian3.fromDegreesArray(farm.coords),
              material: Cesium.Color.fromCssColorString(farm.color).withAlpha(0.4),
              outline: true,
              outlineColor: Cesium.Color.fromCssColorString(farm.color),
              outlineWidth: 2,
            },
            description: `Owner: ${farm.farmer} • Maturity: ${farm.maturity}`,
          });
        });

        // 4. Road Supply Trajectories (Glowing lines connecting farms to factory)
        FLEET_ROUTES.forEach((route) => {
          const degreesArray: number[] = [];
          route.waypoints.forEach((pt) => {
            degreesArray.push(pt.lon, pt.lat);
          });

          viewer.entities.add({
            name: `Supply Corridor: ${route.id}`,
            polyline: {
              positions: Cesium.Cartesian3.fromDegreesArray(degreesArray),
              width: 3.5,
              material: new Cesium.PolylineGlowMaterialProperty({
                glowPower: 0.25,
                color: Cesium.Color.fromCssColorString(route.color).withAlpha(0.8),
              }),
            },
          });
        });

        // 5. Dynamic Fleet Entities with Real-Time Callback Properties
        const truckEntities: Record<string, any> = {};
        FLEET_ROUTES.forEach((truck) => {
          const entity = viewer.entities.add({
            id: truck.id,
            name: `Cane Hauler: ${truck.reg}`,
            position: new Cesium.CallbackProperty(() => {
              const prog = truckProgressRef.current[truck.id] || 0;
              const pos = getPositionAlongRoute(truck.waypoints, prog);
              return Cesium.Cartesian3.fromDegrees(pos.lon, pos.lat, 12);
            }, false),
            billboard: {
              image:
                'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="%2338bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',
              scale: 1.3,
              verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            },
            label: {
              text: new Cesium.CallbackProperty(() => {
                const prog = truckProgressRef.current[truck.id] || 0;
                const status =
                  prog > 0.95
                    ? 'At Unloader'
                    : prog > 0.75
                    ? 'Weighbridge Queue'
                    : 'In Transit';
                return `${truck.reg}\n${truck.tonnage}t • ${status}`;
              }, false),
              font: '10px JetBrains Mono, monospace',
              fillColor: Cesium.Color.WHITE,
              showBackground: true,
              backgroundColor: Cesium.Color.fromCssColorString('#0f172a').withAlpha(0.85),
              pixelOffset: new Cesium.Cartesian2(0, -45),
            },
            description: `Farmer: ${truck.farmer} • Cane: ${truck.variety} • Payload: ${truck.tonnage} Tons`,
          });
          truckEntities[truck.id] = entity;
        });
        truckEntitiesRef.current = truckEntities;

        // 6. Dynamic Atmospheric Boiler Emission Plume
        const plume = viewer.scene.primitives.add(
          new Cesium.ParticleSystem({
            image:
              'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="14" fill="%23fbbf24" opacity="0.65"/></svg>',
            startColor: Cesium.Color.fromCssColorString('#fbbf24').withAlpha(0.75),
            endColor: Cesium.Color.fromCssColorString('#475569').withAlpha(0.0),
            startScale: 2.0,
            endScale: 14.0,
            minimumParticleLife: 3.5,
            maximumParticleLife: 7.0,
            minimumSpeed: 4.0,
            maximumSpeed: 9.0,
            imageSize: new Cesium.Cartesian2(22, 22),
            emissionRate: boilerPlumeDensity,
            modelMatrix: Cesium.Transforms.eastNorthUpToFixedFrame(
              Cesium.Cartesian3.fromDegrees(PLANT_COORDS.lon + 0.0016, PLANT_COORDS.lat + 0.0012, 85)
            ),
            emitter: new Cesium.ConeEmitter(Cesium.Math.toRadians(30.0)),
          })
        );
        plumePrimitiveRef.current = plume;

        // Interactive Left Click Inspector & Macro-to-Micro Transition
        const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
        handler.setInputAction((movement: any) => {
          const picked = viewer.scene.pick(movement.position);
          if (Cesium.defined(picked) && picked.id) {
            const ent = picked.id;
            setSelectedEntity({
              id: ent.id,
              name: ent.name,
              desc: ent.description ? ent.description.getValue() : 'Operational Asset',
            });

            // If user clicked the Milling Tandem Shed -> Zoom and Transition to Digital Twin!
            if (ent.id === 'mill-tandem-shed') {
              viewer.camera.flyTo({
                destination: Cesium.Cartesian3.fromDegrees(PLANT_COORDS.lon, PLANT_COORDS.lat, 80),
                orientation: {
                  pitch: Cesium.Math.toRadians(-88.0),
                },
                duration: 1.6,
                complete: () => {
                  setTimeout(() => router.push('/digital-twin'), 300);
                },
              });
            }
          }
        }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      } catch (err) {
        console.error('Cesium initialization error:', err);
      }
    };

    if (window.Cesium) {
      initCesium();
    } else {
      checkInterval = setInterval(() => {
        if (window.Cesium) {
          clearInterval(checkInterval);
          initCesium();
        }
      }, 250);
    }

    return () => {
      if (checkInterval) clearInterval(checkInterval);
      try {
        if (viewerRef.current && typeof viewerRef.current.destroy === 'function' && !viewerRef.current.isDestroyed()) {
          viewerRef.current.destroy();
          viewerRef.current = null;
        }
      } catch (e) {
        console.warn('Cesium viewer clean-up handled');
      }
    };
  }, [router]);

  // Real-time Fleet Animation Loop (Runs continuously when isPlaying)
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      FLEET_ROUTES.forEach((truck) => {
        const current = truckProgressRef.current[truck.id] || 0;
        // Move trucks forward based on simSpeed
        const increment = 0.008 * simSpeed;
        truckProgressRef.current[truck.id] = (current + increment) % 1.0;
      });

      // Update simulation live metrics
      setLiveStats((prev) => ({
        activeHaulers: 18 + Math.floor(Math.random() * 3),
        caneInTransitTons: 490 + Math.floor(Math.random() * 35),
        crushingSupplyBufferHrs: +(4.2 + (Math.random() * 0.4 - 0.2)).toFixed(1),
        cemsStatus: boilerPlumeDensity > 40 ? 'Borderline (84 mg/Nm³)' : 'Compliant (38 mg/Nm³)',
      }));
    }, 150);

    return () => clearInterval(interval);
  }, [isPlaying, simSpeed, boilerPlumeDensity]);

  // Interactive Wind & Emission Plume simulation controller
  const handlePlumeTrigger = (density: number) => {
    setBoilerPlumeDensity(density);
    if (plumePrimitiveRef.current) {
      plumePrimitiveRef.current.emissionRate = density;
    }
  };

  const resetSimulation = () => {
    truckProgressRef.current = {
      'TRUCK-101': 0.1,
      'TRUCK-102': 0.5,
      'TRUCK-103': 0.8,
    };
    handlePlumeTrigger(25);
    setSimSpeed(1);
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#070b14] rounded-xl border border-[#1e293b] select-none">
      {/* 3D Cesium WebGL Container - Absolute inset ensures rigid pixel bounds */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Top Left: GIS Spatial Info Header */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2.5 bg-[#0f172a]/90 backdrop-blur-md px-3.5 py-2 rounded-lg border border-[#334155] shadow-lg">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#10b981] animate-pulse" />
          <span className="text-xs font-bold text-[#f1f5f9] tracking-wide">
            DYNAMIC 3D GIS CANE LOGISTICS & EMISSION TWIN
          </span>
        </div>
        <span className="text-[10px] text-[#38bdf8] bg-[#38bdf8]/10 px-2 py-0.5 rounded border border-[#38bdf8]/20 font-mono">
          MAHARASHTRA CANE BELT • 16.852° N, 74.568° E
        </span>
      </div>

      {/* Top Right: Live Yard Telematics Ticker */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2 bg-[#0f172a]/90 backdrop-blur-md px-3.5 py-2 rounded-lg border border-[#334155] shadow-lg">
        <div className="flex items-center gap-4 text-xs font-mono">
          <div>
            <span className="text-[#64748b] text-[10px] block">LIVE HAULERS</span>
            <span className="text-[#38bdf8] font-bold">{liveStats.activeHaulers} Active</span>
          </div>
          <div className="w-px h-6 bg-[#334155]" />
          <div>
            <span className="text-[#64748b] text-[10px] block">CANE IN TRANSIT</span>
            <span className="text-[#f59e0b] font-bold">{liveStats.caneInTransitTons} Tons</span>
          </div>
          <div className="w-px h-6 bg-[#334155]" />
          <div>
            <span className="text-[#64748b] text-[10px] block">SUPPLY BUFFER</span>
            <span className="text-[#10b981] font-bold">{liveStats.crushingSupplyBufferHrs} hrs</span>
          </div>
        </div>
      </div>

      {/* Bottom Floating Simulation Control Bar */}
      <div className="absolute bottom-4 left-4 z-10 flex items-center gap-3 bg-[#0f172a]/95 backdrop-blur-md px-4 py-2.5 rounded-xl border border-[#38bdf8]/30 shadow-2xl">
        {/* Play / Pause Toggle */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsPlaying(!isPlaying)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all ${
            isPlaying
              ? 'bg-[#10b981]/20 border border-[#10b981]/40 text-[#10b981]'
              : 'bg-[#f59e0b]/20 border border-[#f59e0b]/40 text-[#f59e0b]'
          }`}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isPlaying ? 'RUNNING' : 'PAUSED'}</span>
        </motion.button>

        {/* Speed Controls */}
        <div className="flex items-center gap-1 bg-[#1e293b] p-1 rounded-lg border border-[#334155] text-[11px] font-mono">
          {[1, 2, 5].map((speed) => (
            <button
              key={speed}
              onClick={() => setSimSpeed(speed)}
              className={`px-2 py-0.5 rounded transition-all ${
                simSpeed === speed
                  ? 'bg-[#38bdf8] text-[#0f172a] font-bold'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              {speed}x
            </button>
          ))}
        </div>

        <div className="w-px h-6 bg-[#334155]" />

        {/* Boiler Plume Spike Trigger (Simulation scenario) */}
        <button
          onClick={() => handlePlumeTrigger(boilerPlumeDensity === 25 ? 65 : 25)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
            boilerPlumeDensity > 30
              ? 'bg-[#ef4444]/20 border-[#ef4444]/50 text-[#ef4444]'
              : 'bg-[#1e293b] border-[#334155] text-[#94a3b8] hover:text-[#f1f5f9]'
          }`}
        >
          <Wind className="w-3.5 h-3.5 text-[#f59e0b]" />
          <span>{boilerPlumeDensity > 30 ? 'Plume Spike (Active)' : 'Simulate Emission Spike'}</span>
        </button>

        {/* Reset Simulation */}
        <button
          onClick={resetSimulation}
          className="p-1.5 rounded-lg bg-[#1e293b] hover:bg-[#334155] text-[#94a3b8] hover:text-white transition-all border border-[#334155]"
          title="Reset Simulation Positions"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom Right: Quick Fly-In to Micro Digital Twin */}
      <div className="absolute bottom-4 right-16 z-10">
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => router.push('/digital-twin')}
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#38bdf8] text-white text-xs font-bold shadow-lg shadow-sky-500/30 border border-sky-300/40"
        >
          <Factory className="w-4 h-4" />
          <span>Drill Down to Factory Tandem</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </motion.button>
      </div>

      {/* Selected Entity Card */}
      <AnimatePresence>
        {selectedEntity && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="absolute top-16 left-3 z-10 bg-[#0f172a]/95 backdrop-blur-md p-3.5 rounded-xl border border-[#38bdf8]/40 shadow-2xl max-w-sm"
          >
            <div className="flex items-center justify-between pb-1.5 border-b border-[#334155] mb-2">
              <span className="text-xs font-bold text-[#f1f5f9]">{selectedEntity.name}</span>
              <button
                onClick={() => setSelectedEntity(null)}
                className="text-xs text-[#64748b] hover:text-white px-1"
              >
                ✕
              </button>
            </div>
            <p className="text-[11px] text-[#94a3b8] mb-3 leading-relaxed">{selectedEntity.desc}</p>
            {selectedEntity.id === 'mill-tandem-shed' && (
              <button
                onClick={() => router.push('/digital-twin')}
                className="w-full flex items-center justify-center gap-2 py-2 bg-[#22d3ee]/20 hover:bg-[#22d3ee]/30 text-[#22d3ee] rounded-lg text-xs font-bold border border-[#22d3ee]/40 transition-all shadow-md"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Enter 3D Mill Floor Twin</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
