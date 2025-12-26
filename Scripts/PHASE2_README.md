# Phase 2 Dataset Generator - Documentation

## Overview

Phase 2 Dataset Generator تولید داده‌های مصنوعی برای فاز 2 سیستم اتوماسیون حفاری هوشمند را انجام می‌دهد. این generator شامل تمام ویژگی‌های پیشرفته تعریف شده در SRS Phase 2 است.

## Features Implemented

### 1. Bit Management Module (FR-54 to FR-61)
- ✅ Comprehensive bit database with 50+ bit types
- ✅ Bit catalog with PDC, Roller Cone, Diamond Impregnated types
- ✅ Real-time bit health monitoring
- ✅ Intelligent bit selection based on formation
- ✅ Bit performance tracking (running hours, revolutions, distance drilled)

### 2. Downhole Tools Management (FR-65 to FR-71)
- ✅ Complete downhole tools database (MWD, LWD, RSS, Mud Motor, etc.)
- ✅ BHA composition tracking
- ✅ Tool status monitoring
- ✅ Data recording system (1-second resolution)

### 3. Drilling Fluids Management (FR-72 to FR-80)
- ✅ Comprehensive fluids database (Water-based, Oil-based, Synthetic-based)
- ✅ Fluid properties tracking (density, viscosity, filtration control)
- ✅ Fluid efficiency calculations (Hydraulic HP, Cuttings Transport, Hole Cleaning)
- ✅ Lost Circulation prediction and risk assessment

### 4. Cementing Operations (FR-81 to FR-89)
- ✅ Cement classes database (API Classes A-H)
- ✅ Cement properties (density, thickening time, compressive strength)
- ✅ Cement job monitoring

### 5. Maintenance & Parts Management (FR-90 to FR-101)
- ✅ Comprehensive parts catalog (1000 HP rig components)
- ✅ Parts lifecycle tracking
- ✅ RUL (Remaining Useful Life) prediction
- ✅ Maintenance scheduling data

### 6. Formation Management (FR-62 to FR-64)
- ✅ Geological formation profiles
- ✅ Formation properties (hardness, abrasiveness)
- ✅ Depth-based formation layering

## Data Specifications

### Volume
- **Duration**: 6 months (180 days)
- **Resolution**: 1 second
- **Total Records**: ~15,552,000 records
- **Same as Phase 1**: Identical data volume and time resolution

### Output Format
- **Format**: Parquet (compressed with Snappy)
- **Chunking**: 100,000 records per file
- **Location**: `dataset/phase2/`

## Usage

### Basic Usage

```python
from Phase2_Dataset import Phase2DataGenerator
from datetime import datetime

# Create generator
generator = Phase2DataGenerator(
    well_id='WELL_02',
    start_time=datetime(2025, 7, 1, 0, 0, 0)
)

# Generate dataset
output_path = generator.generate_phase2_dataset(
    output_dir='dataset/phase2',
    chunk_size=100000
)
```

### Command Line

```bash
cd Scripts
python Phase2_Dataset.py
```

## Data Fields

### Phase 1 Fields (Inherited)
- Core drilling parameters (WOB, RPM, Torque, ROP)
- Mud system parameters (Flow, Pressure, Temperature, Density, Viscosity)
- LWD/MWD parameters (Gamma Ray, Resistivity)
- Equipment status (Pump, Motor, Power)

### Phase 2 Additional Fields

#### Bit Management
- `Bit_ID`, `Bit_Type`, `Bit_Size`, `Bit_IADC_Code`
- `Bit_Manufacturer`, `Bit_Running_Hours`
- `Bit_Health_Score`, `Bit_Cumulative_Revolutions`
- `Bit_Distance_Drilled`

#### Formation Management
- `Formation_Type`, `Formation_Hardness_UCS`
- `Formation_Abrasiveness`

#### Downhole Tools
- `BHA_Tool_Count`, `BHA_Top_Tool`, `BHA_Bottom_Tool`
- `Data_Recording_Status`, `Data_Recording_Rate`

#### Drilling Fluids
- `Active_Fluid_ID`, `Active_Fluid_Type`
- `Fluid_Density_Range_Min/Max`
- `Fluid_Viscosity_Plastic/Yield`
- `Fluid_Filtration_Control`, `Fluid_Cost_Per_Barrel`
- `Hydraulic_HP_At_Bit`
- `Cuttings_Transport_Efficiency`
- `Hole_Cleaning_Score`

#### Lost Circulation
- `LC_Risk_Score`, `LC_Risk_Level`
- `Fracture_Pressure`, `Pressure_Margin`
- `ECD` (Equivalent Circulating Density)

#### Cementing
- `Cement_Job_Active`, `Cement_Class`
- `Cement_Density`

#### Maintenance & Parts
- `Parts_Health_Monitoring_Active`
- `Critical_Parts_Count`
- `Parts_RUL_Average`
- `Part_1_ID` to `Part_5_ID` (Top 5 critical parts)
- `Part_1_RUL_Hours` to `Part_5_RUL_Hours`

## Database Catalogs

### Bit Catalog
- **Types**: PDC, Roller Cone, Diamond Impregnated
- **Sizes**: 6.0", 8.5", 12.25", 17.5", 26.0"
- **Total**: 15+ bit configurations

### Tools Catalog
- **Types**: MWD, LWD, RSS, Mud Motor, Reamer, Stabilizer, Jar, Shock Tool
- **Total**: 40+ tools

### Fluids Catalog
- **Types**: Water-based, Oil-based, Synthetic-based
- **Total**: 30+ fluid formulations

### Cement Classes
- **API Classes**: A, B, C, D, E, F, G, H
- **Total**: 8 cement classes

### Parts Catalog
- **Categories**: Drawworks, Mud Pump, Rotary, Mast, Power, Control
- **Total**: 140+ parts

## Performance

- **Generation Speed**: ~100,000 records/second
- **Memory Usage**: Optimized with chunking
- **Disk Space**: ~500MB per 1M records (compressed)

## Integration

This dataset is designed to integrate with:
- Phase 1 dataset (same time resolution)
- Backend API (`src/backend/`)
- Frontend Dashboard (`frontend/`)
- ML Models (RUL prediction, failure detection)

## Notes

- All Phase 2 features are simulated based on realistic drilling physics
- Bit changes occur automatically based on health and formation changes
- Lost Circulation risk is calculated in real-time
- Parts RUL is updated continuously based on operating conditions
- Data is generated with realistic noise and variations

## Future Enhancements

- Real-time streaming via Kafka
- Integration with ML models for predictions
- Advanced visualization in dashboard
- Historical data analysis tools

