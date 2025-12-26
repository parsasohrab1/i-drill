"""
Phase 2 Dataset Generator - Advanced Features
=============================================

این اسکریپت برای تولید داده‌های مصنوعی فاز 2 مطابق با مشخصات SRS طراحی شده است.
شامل تمام ویژگی‌های پیشرفته:
- Bit Management & Selection
- Downhole Tools Monitoring
- Drilling Fluids Optimization
- Cementing Operations
- Maintenance & Parts Management
- Formation Management

نیازمندی‌های SRS Phase 2 پیاده‌سازی شده:
- FR-54 to FR-111: All Phase 2 functional requirements
- Same data volume as Phase 1: 6 months, 1-second resolution (~15.5M records)
"""

import pandas as pd
import numpy as np
import json
import os
import sys
from datetime import datetime, timedelta
from typing import Dict, List, Tuple, Optional
import random
from pathlib import Path
from enum import Enum

# اضافه کردن مسیر ماژول‌های فیزیک حفاری
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'src', 'drilling_env'))
try:
    from drilling_physics import DrillingPhysics, FormationType, AbnormalCondition
except ImportError:
    print("Warning: Could not import drilling_physics. Using fallback classes.")
    class FormationType(Enum):
        SOFT_SAND = 'soft_sand'
        HARD_SAND = 'hard_sand'
        LIMESTONE = 'limestone'
        DOLOMITE = 'dolomite'
        SOFT_SHALE = 'soft_shale'
        HARD_SHALE = 'hard_shale'

# Bit Types
class BitType(Enum):
    PDC = 'PDC'
    ROLLER_CONE = 'Roller_Cone'
    DIAMOND_IMPREGNATED = 'Diamond_Impregnated'
    DIAMOND_BIT = 'Diamond_Bit'
    TSP = 'TSP'

# Fluid Types
class FluidType(Enum):
    WATER_BASED = 'Water_Based'
    OIL_BASED = 'Oil_Based'
    SYNTHETIC_BASED = 'Synthetic_Based'
    BRINE = 'Brine'
    POLYMER = 'Polymer'

# Cement Classes
class CementClass(Enum):
    CLASS_A = 'Class_A'
    CLASS_B = 'Class_B'
    CLASS_C = 'Class_C'
    CLASS_D = 'Class_D'
    CLASS_E = 'Class_E'
    CLASS_F = 'Class_F'
    CLASS_G = 'Class_G'
    CLASS_H = 'Class_H'

class Phase2DataGenerator:
    """تولیدکننده داده‌های فاز 2 با تمام ویژگی‌های پیشرفته"""
    
    def __init__(self, well_id: str = 'WELL_02', start_time: datetime = None):
        # پارامترهای SRS - همانند فاز 1
        self.duration_days = 180  # 6 ماه
        self.freq_seconds = 1     # فرکانس 1 ثانیه
        self.start_time = start_time or datetime(2025, 7, 1, 0, 0, 0)  # شروع فاز 2
        
        # محاسبه تعداد رکوردها
        self.total_seconds = self.duration_days * 24 * 3600
        self.total_records = self.total_seconds  # ~15,552,000 رکورد
        
        self.well_id = well_id
        
        # Initialize Phase 2 specific data structures
        self._initialize_bit_database()
        self._initialize_tools_database()
        self._initialize_fluids_database()
        self._initialize_cement_database()
        self._initialize_parts_database()
        self._initialize_formation_profiles()
        
        # Current operational state
        self.current_bit = None
        self.current_bha = []
        self.current_fluid = None
        self.current_formation = FormationType.SOFT_SAND
        self.current_depth = 0.0
        
        print(f"🎯 Phase 2 Dataset Generator Initialized")
        print(f"📊 Configuration:")
        print(f"   - Well ID: {self.well_id}")
        print(f"   - Duration: {self.duration_days} days (6 months)")
        print(f"   - Frequency: {self.freq_seconds} second")
        print(f"   - Total Records: {self.total_records:,}")
        print(f"   - Bit Types: {len(self.bit_catalog)}")
        print(f"   - Tools: {len(self.tools_catalog)}")
        print(f"   - Fluids: {len(self.fluids_catalog)}")
        print(f"   - Cement Classes: {len(self.cement_classes)}")
        print(f"   - Parts: {len(self.parts_catalog)}")
    
    def _initialize_bit_database(self):
        """ایجاد دیتابیس بیت‌ها (FR-54)"""
        self.bit_catalog = []
        bit_types = [BitType.PDC, BitType.ROLLER_CONE, BitType.DIAMOND_IMPREGNATED]
        sizes = [6.0, 8.5, 12.25, 17.5, 26.0]  # inches
        
        for i, bit_type in enumerate(bit_types):
            for size in sizes:
                self.bit_catalog.append({
                    'bit_id': f'BIT_{bit_type.value}_{size:.1f}_{i:03d}',
                    'bit_type': bit_type.value,
                    'size': size,
                    'iadc_code': f'IADC_{random.randint(1, 8)}',
                    'manufacturer': random.choice(['Baker Hughes', 'Halliburton', 'Schlumberger', 'Weatherford']),
                    'recommended_formation': random.choice([ft.value for ft in FormationType]),
                    'max_wob': random.uniform(30000, 60000),
                    'max_rpm': random.uniform(150, 250),
                    'expected_life_hours': random.uniform(50, 200),
                    'cost': random.uniform(50000, 200000)
                })
    
    def _initialize_tools_database(self):
        """ایجاد دیتابیس ابزارهای downhole (FR-65)"""
        tool_types = ['MWD', 'LWD', 'RSS', 'Mud_Motor', 'Reamer', 'Stabilizer', 'Jar', 'Shock_Tool']
        self.tools_catalog = []
        
        for tool_type in tool_types:
            for i in range(5):  # 5 نمونه از هر نوع
                self.tools_catalog.append({
                    'tool_id': f'TOOL_{tool_type}_{i:03d}',
                    'tool_type': tool_type,
                    'manufacturer': random.choice(['Baker Hughes', 'Halliburton', 'Schlumberger']),
                    'service_hours': random.uniform(0, 1000),
                    'next_service_due': random.uniform(100, 500),
                    'calibration_status': random.choice(['Valid', 'Expired', 'Pending']),
                    'location': random.choice(['Surface', 'In_Hole', 'Workshop', 'Vendor'])
                })
    
    def _initialize_fluids_database(self):
        """ایجاد دیتابیس سیالات حفاری (FR-72)"""
        self.fluids_catalog = []
        fluid_types = [FluidType.WATER_BASED, FluidType.OIL_BASED, FluidType.SYNTHETIC_BASED]
        
        for fluid_type in fluid_types:
            for i in range(10):  # 10 فرمولاسیون از هر نوع
                self.fluids_catalog.append({
                    'fluid_id': f'FLUID_{fluid_type.value}_{i:03d}',
                    'fluid_type': fluid_type.value,
                    'density_range_min': random.uniform(8.5, 12.0),
                    'density_range_max': random.uniform(12.0, 18.0),
                    'viscosity_plastic': random.uniform(10, 50),
                    'viscosity_yield': random.uniform(5, 25),
                    'filtration_control': random.uniform(2, 15),
                    'ph': random.uniform(7.5, 11.0),
                    'cost_per_barrel': random.uniform(50, 300),
                    'environmental_class': random.choice(['A', 'B', 'C'])
                })
    
    def _initialize_cement_database(self):
        """ایجاد دیتابیس سیمان (FR-81)"""
        self.cement_classes = []
        cement_classes = [CementClass.CLASS_A, CementClass.CLASS_B, CementClass.CLASS_C,
                         CementClass.CLASS_D, CementClass.CLASS_E, CementClass.CLASS_F,
                         CementClass.CLASS_G, CementClass.CLASS_H]
        
        for cement_class in cement_classes:
            self.cement_classes.append({
                'cement_id': f'CEMENT_{cement_class.value}',
                'cement_class': cement_class.value,
                'density_range_min': random.uniform(10, 14),
                'density_range_max': random.uniform(14, 20),
                'thickening_time_min': random.uniform(1, 3),
                'thickening_time_max': random.uniform(3, 8),
                'compressive_strength_24h': random.uniform(1000, 5000),
                'compressive_strength_7d': random.uniform(3000, 8000),
                'fluid_loss': random.uniform(50, 200),
                'free_water': random.uniform(0, 5)
            })
    
    def _initialize_parts_database(self):
        """ایجاد دیتابیس قطعات یدکی (FR-90)"""
        part_categories = [
            'Drawworks_Brake_Band', 'Drawworks_Clutch', 'Mud_Pump_Liner',
            'Mud_Pump_Piston', 'Mud_Pump_Valve', 'Rotary_Swivel_Bearing',
            'Rotary_Table_Gear', 'Crown_Sheave', 'Wire_Rope', 'Diesel_Engine_Piston',
            'Alternator_Bearing', 'PLC_Module', 'Sensor_Transducer', 'Hydraulic_Pump'
        ]
        
        self.parts_catalog = []
        for category in part_categories:
            for i in range(10):  # 10 قطعه از هر دسته
                self.parts_catalog.append({
                    'part_id': f'PART_{category}_{i:03d}',
                    'part_category': category,
                    'manufacturer': random.choice(['Caterpillar', 'National Oilwell Varco', 'Schlumberger', 'Halliburton']),
                    'expected_life_hours': random.uniform(2000, 10000),
                    'cost': random.uniform(500, 50000),
                    'lead_time_days': random.uniform(7, 90),
                    'stock_level': random.randint(0, 20),
                    'min_stock': random.randint(2, 5),
                    'max_stock': random.randint(10, 30)
                })
    
    def _initialize_formation_profiles(self):
        """ایجاد پروفایل‌های سازند (FR-62, FR-63)"""
        self.formation_profiles = [
            {'depth_range': (0, 2000), 'formation_type': FormationType.SOFT_SAND, 'hardness_ucs': 2000, 'abrasiveness': 0.3},
            {'depth_range': (2000, 5000), 'formation_type': FormationType.LIMESTONE, 'hardness_ucs': 5000, 'abrasiveness': 0.5},
            {'depth_range': (5000, 8000), 'formation_type': FormationType.HARD_SAND, 'hardness_ucs': 8000, 'abrasiveness': 0.7},
            {'depth_range': (8000, 12000), 'formation_type': FormationType.DOLOMITE, 'hardness_ucs': 12000, 'abrasiveness': 0.9}
        ]
    
    def _get_current_formation(self, depth: float) -> Dict:
        """دریافت خواص سازند فعلی بر اساس عمق"""
        for profile in self.formation_profiles:
            if profile['depth_range'][0] <= depth < profile['depth_range'][1]:
                return profile
        return self.formation_profiles[-1]  # آخرین سازند
    
    def _select_bit_for_formation(self, formation: Dict) -> Dict:
        """انتخاب بیت مناسب برای سازند (FR-60)"""
        suitable_bits = [b for b in self.bit_catalog 
                        if b['recommended_formation'] == formation['formation_type'].value]
        if not suitable_bits:
            suitable_bits = self.bit_catalog  # fallback
        
        return random.choice(suitable_bits)
    
    def _calculate_bit_health(self, bit: Dict, running_hours: float, wob: float, rpm: float, vibration: float) -> float:
        """محاسبه سلامت بیت (FR-58)"""
        base_health = 100.0
        
        # تأثیر ساعات کار
        hours_factor = 1.0 - (running_hours / bit['expected_life_hours']) * 0.5
        
        # تأثیر WOB بیش از حد
        wob_factor = 1.0
        if wob > bit['max_wob'] * 0.9:
            wob_factor = 0.8
        elif wob > bit['max_wob']:
            wob_factor = 0.5
        
        # تأثیر RPM بیش از حد
        rpm_factor = 1.0
        if rpm > bit['max_rpm'] * 0.9:
            rpm_factor = 0.85
        
        # تأثیر ارتعاش
        vibration_factor = max(0.5, 1.0 - vibration / 10.0)
        
        health = base_health * hours_factor * wob_factor * rpm_factor * vibration_factor
        return max(0.0, min(100.0, health))
    
    def _calculate_lost_circulation_risk(self, depth: float, mud_pressure: float, formation: Dict) -> Dict:
        """محاسبه ریسک Lost Circulation (FR-76)"""
        # فشار شکست تقریبی (psi)
        fracture_gradient = 0.5 + (depth / 1000) * 0.1  # psi/ft
        fracture_pressure = fracture_gradient * depth
        
        # ECD (Equivalent Circulating Density)
        ecd = mud_pressure / (depth * 0.052) if depth > 0 else 0
        
        # محاسبه ریسک
        pressure_margin = fracture_pressure - mud_pressure
        risk_score = 0.0
        
        if pressure_margin < 200:
            risk_score = 90.0  # Critical
        elif pressure_margin < 500:
            risk_score = 70.0  # High
        elif pressure_margin < 1000:
            risk_score = 50.0  # Medium
        else:
            risk_score = 20.0  # Low
        
        # تأثیر نوع سازند
        if formation['formation_type'] in [FormationType.SOFT_SAND, FormationType.HARD_SAND]:
            risk_score += 10.0  # سازندهای شنی بیشتر مستعد LC هستند
        
        risk_level = 'Low'
        if risk_score >= 80:
            risk_level = 'Critical'
        elif risk_score >= 60:
            risk_level = 'High'
        elif risk_score >= 40:
            risk_level = 'Medium'
        
        return {
            'lc_risk_score': min(100.0, risk_score),
            'lc_risk_level': risk_level,
            'fracture_pressure': fracture_pressure,
            'pressure_margin': pressure_margin,
            'ecd': ecd
        }
    
    def _calculate_fluid_efficiency(self, mud_flow: float, mud_pressure: float, depth: float) -> Dict:
        """محاسبه کارایی سیال (FR-75)"""
        # Hydraulic Horsepower at Bit
        hhp_at_bit = (mud_flow * mud_pressure) / 1714  # HP
        
        # Cuttings Transport Efficiency (simplified)
        transport_efficiency = min(100.0, (mud_flow / 1000) * 50 + (mud_pressure / 5000) * 30)
        
        # Hole Cleaning Effectiveness
        cleaning_score = min(100.0, transport_efficiency * 0.8 + (mud_flow / 1200) * 20)
        
        return {
            'hydraulic_hp_at_bit': hhp_at_bit,
            'cuttings_transport_efficiency': transport_efficiency,
            'hole_cleaning_score': cleaning_score
        }
    
    def _calculate_parts_rul(self, part: Dict, operating_hours: float, load_factor: float, temp_factor: float) -> float:
        """محاسبه RUL قطعات (FR-93)"""
        base_life = part['expected_life_hours']
        
        # تأثیر بار عملیاتی
        life_reduction_load = 1.0 - (load_factor - 0.5) * 0.3
        
        # تأثیر دما
        life_reduction_temp = 1.0 - (temp_factor - 0.5) * 0.2
        
        adjusted_life = base_life * life_reduction_load * life_reduction_temp
        remaining_life = max(0.0, adjusted_life - operating_hours)
        
        return remaining_life
    
    def generate_phase2_dataset(self, output_dir: str = 'dataset/phase2', chunk_size: int = 100000) -> str:
        """تولید دیتاست فاز 2 با تمام ویژگی‌ها"""
        print(f"\n🚀 Starting Phase 2 Dataset Generation...")
        
        os.makedirs(output_dir, exist_ok=True)
        
        # Initialize operational state
        current_time = self.start_time
        current_depth = 0.0
        bit_running_hours = 0.0
        current_bit = self._select_bit_for_formation(self.formation_profiles[0])
        
        # Initialize BHA
        current_bha = random.sample(self.tools_catalog[:10], 5)  # 5 ابزار در BHA
        
        # Initialize fluid
        current_fluid = random.choice(self.fluids_catalog)
        
        # Initialize parts operating hours
        parts_operating_hours = {part['part_id']: random.uniform(0, part['expected_life_hours'] * 0.7) 
                                for part in self.parts_catalog[:20]}  # 20 قطعه فعال
        
        data_records = []
        file_counter = 0
        
        for i in range(self.total_records):
            if i % chunk_size == 0 and i > 0:
                # Save chunk
                df = pd.DataFrame(data_records)
                filepath = os.path.join(output_dir, f'{self.well_id}_phase2_chunk_{file_counter:04d}.parquet')
                df.to_parquet(filepath, compression='snappy', index=False)
                print(f"   Saved chunk {file_counter}: {len(data_records):,} records - Depth: {current_depth:.1f}ft")
                data_records = []
                file_counter += 1
            
            if i % 100000 == 0:
                progress = (i / self.total_records) * 100
                print(f"   Progress: {progress:.1f}% - Depth: {current_depth:.1f}ft - Time: {current_time}")
            
            # Get current formation
            formation = self._get_current_formation(current_depth)
            
            # Check if bit change needed (based on health or formation change)
            bit_health = self._calculate_bit_health(current_bit, bit_running_hours, 25000, 120, 2.0)
            if bit_health < 30.0 or (i > 0 and i % 500000 == 0):  # Change bit every ~5.8 days
                current_bit = self._select_bit_for_formation(formation)
                bit_running_hours = 0.0
            
            # Generate core drilling parameters (same as Phase 1)
            wob = np.random.normal(25000, 3000)
            rpm = np.random.normal(120, 15)
            torque = wob * 0.02 + np.random.normal(0, 500)
            rop = wob * 0.0005 + rpm * 0.1 + np.random.normal(0, 2)
            
            # Update depth
            depth_increment = rop / 3600  # ft per second
            current_depth += max(0, depth_increment)
            
            # Mud parameters
            mud_flow = np.random.normal(1000, 100)  # gpm
            mud_pressure = 2000 + current_depth * 0.4 + np.random.normal(0, 200)  # psi
            mud_temperature = 60 + current_depth * 0.01 + np.random.normal(0, 3)
            mud_density = np.random.normal(12.0, 0.5)  # ppg
            mud_viscosity = np.random.normal(30, 5)  # cP
            
            # LWD/MWD parameters
            gamma_ray = 50 + formation['hardness_ucs'] / 100 + np.random.normal(0, 10)
            resistivity = 20 + formation['hardness_ucs'] / 50 + np.random.normal(0, 5)
            
            # Calculate Phase 2 specific metrics
            bit_health = self._calculate_bit_health(current_bit, bit_running_hours, wob, rpm, 2.0)
            lc_risk = self._calculate_lost_circulation_risk(current_depth, mud_pressure, formation)
            fluid_efficiency = self._calculate_fluid_efficiency(mud_flow, mud_pressure, current_depth)
            
            # Update parts RUL
            parts_rul = {}
            for part_id, hours in list(parts_operating_hours.items())[:10]:  # Top 10 parts
                part = next(p for p in self.parts_catalog if p['part_id'] == part_id)
                load_factor = wob / 50000
                temp_factor = mud_temperature / 150
                rul = self._calculate_parts_rul(part, hours, load_factor, temp_factor)
                parts_rul[part_id] = rul
                parts_operating_hours[part_id] += 1/3600  # Add 1 second
            
            bit_running_hours += 1/3600
            
            # Build record with Phase 1 + Phase 2 data
            record = {
                # Core identifiers
                'Timestamp': current_time,
                'Well_ID': self.well_id,
                'Phase': 'Phase_2',
                'Depth': current_depth,
                
                # Phase 1 Core Drilling Parameters
                'WOB': wob,
                'RPM': rpm,
                'Torque': torque,
                'ROP': rop,
                'Mud_Flow_Rate': mud_flow,
                'Mud_Pressure': mud_pressure,
                'Mud_Temperature': mud_temperature,
                'Mud_Density': mud_density,
                'Mud_Viscosity': mud_viscosity,
                'Mud_PH': np.random.normal(8.5, 0.2),
                'Gamma_Ray': gamma_ray,
                'Resistivity': resistivity,
                'Hook_Load': wob + np.random.normal(200000, 20000),
                'Vibration_Level': np.random.normal(2.0, 0.5),
                'Bit_Temperature': mud_temperature + np.random.normal(20, 5),
                'Motor_Temperature': np.random.normal(75, 5),
                'Power_Consumption': np.random.normal(300, 30),
                
                # Phase 2: Bit Management (FR-54 to FR-61)
                'Bit_ID': current_bit['bit_id'],
                'Bit_Type': current_bit['bit_type'],
                'Bit_Size': current_bit['size'],
                'Bit_IADC_Code': current_bit['iadc_code'],
                'Bit_Manufacturer': current_bit['manufacturer'],
                'Bit_Running_Hours': bit_running_hours,
                'Bit_Health_Score': bit_health,
                'Bit_Cumulative_Revolutions': rpm * bit_running_hours * 60,
                'Bit_Distance_Drilled': current_depth,
                
                # Phase 2: Formation Management (FR-62 to FR-64)
                'Formation_Type': formation['formation_type'].value,
                'Formation_Hardness_UCS': formation['hardness_ucs'],
                'Formation_Abrasiveness': formation['abrasiveness'],
                
                # Phase 2: Downhole Tools (FR-65 to FR-71)
                'BHA_Tool_Count': len(current_bha),
                'BHA_Top_Tool': current_bha[0]['tool_id'] if current_bha else None,
                'BHA_Bottom_Tool': current_bha[-1]['tool_id'] if current_bha else None,
                'Data_Recording_Status': 'Active',
                'Data_Recording_Rate': 1.0,  # 1 second
                
                # Phase 2: Drilling Fluids (FR-72 to FR-80)
                'Active_Fluid_ID': current_fluid['fluid_id'],
                'Active_Fluid_Type': current_fluid['fluid_type'],
                'Fluid_Density_Range_Min': current_fluid['density_range_min'],
                'Fluid_Density_Range_Max': current_fluid['density_range_max'],
                'Fluid_Viscosity_Plastic': current_fluid['viscosity_plastic'],
                'Fluid_Viscosity_Yield': current_fluid['viscosity_yield'],
                'Fluid_Filtration_Control': current_fluid['filtration_control'],
                'Fluid_Cost_Per_Barrel': current_fluid['cost_per_barrel'],
                'Hydraulic_HP_At_Bit': fluid_efficiency['hydraulic_hp_at_bit'],
                'Cuttings_Transport_Efficiency': fluid_efficiency['cuttings_transport_efficiency'],
                'Hole_Cleaning_Score': fluid_efficiency['hole_cleaning_score'],
                
                # Phase 2: Lost Circulation (FR-76 to FR-78)
                'LC_Risk_Score': lc_risk['lc_risk_score'],
                'LC_Risk_Level': lc_risk['lc_risk_level'],
                'Fracture_Pressure': lc_risk['fracture_pressure'],
                'Pressure_Margin': lc_risk['pressure_margin'],
                'ECD': lc_risk['ecd'],
                
                # Phase 2: Cementing (FR-81 to FR-89) - Only during cementing operations
                'Cement_Job_Active': 1 if i % 1000000 == 0 else 0,  # Occasional cementing
                'Cement_Class': random.choice([c['cement_class'] for c in self.cement_classes]) if i % 1000000 == 0 else None,
                'Cement_Density': random.uniform(12, 16) if i % 1000000 == 0 else None,
                
                # Phase 2: Maintenance & Parts (FR-90 to FR-101)
                'Parts_Health_Monitoring_Active': 1,
                'Critical_Parts_Count': len([p for p in parts_rul.values() if p < 100]),
                'Parts_RUL_Average': np.mean(list(parts_rul.values())) if parts_rul else None,
                'Maintenance_Flag': 1 if any(rul < 50 for rul in parts_rul.values()) else 0,
                
                # Equipment status
                'Pump_Status': 1,
                'Power_Consumption': np.random.normal(300, 30)
            }
            
            # Add top 5 parts RUL
            sorted_parts = sorted(parts_rul.items(), key=lambda x: x[1])[:5]
            for idx, (part_id, rul) in enumerate(sorted_parts):
                record[f'Part_{idx+1}_ID'] = part_id
                record[f'Part_{idx+1}_RUL_Hours'] = rul
            
            data_records.append(record)
            current_time += timedelta(seconds=1)
        
        # Save final chunk
        if data_records:
            df = pd.DataFrame(data_records)
            filepath = os.path.join(output_dir, f'{self.well_id}_phase2_chunk_{file_counter:04d}.parquet')
            df.to_parquet(filepath, compression='snappy', index=False)
            print(f"   Saved final chunk {file_counter}: {len(data_records):,} records")
        
        print(f"\n✅ Phase 2 Dataset Generation Complete!")
        print(f"   Total Records: {self.total_records:,}")
        print(f"   Output Directory: {output_dir}")
        print(f"   Files Created: {file_counter + 1}")
        
        return output_dir


if __name__ == "__main__":
    # Generate Phase 2 dataset
    generator = Phase2DataGenerator(well_id='WELL_02', start_time=datetime(2025, 7, 1, 0, 0, 0))
    output_path = generator.generate_phase2_dataset(output_dir='dataset/phase2')
    
    print(f"\n📊 Phase 2 Dataset Summary:")
    print(f"   - Well ID: WELL_02")
    print(f"   - Phase: Phase 2 (Advanced Features)")
    print(f"   - Duration: 6 months (180 days)")
    print(f"   - Resolution: 1 second")
    print(f"   - Total Records: ~15,552,000")
    print(f"   - Output: {output_path}")

