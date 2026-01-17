//! Electric and magnetic field definitions

use pyo3::prelude::*;
use pyo3::types::PyList;

/// Electric field representation
#[pyclass]
pub struct ElectricField {
    #[pyo3(get, set)]
    pub id: String,
    #[pyo3(get, set)]
    pub e_vector: Vec<f64>,
    #[pyo3(get, set)]
    pub region_type: String,
}

#[pymethods]
impl ElectricField {
    #[new]
    fn new(id: String, e_vector: Vec<f64>, region_type: String) -> Self {
        ElectricField {
            id,
            e_vector,
            region_type,
        }
    }
}

/// Magnetic field representation
#[pyclass]
pub struct MagneticField {
    #[pyo3(get, set)]
    pub id: String,
    #[pyo3(get, set)]
    pub b_vector: Vec<f64>,
    #[pyo3(get, set)]
    pub region_type: String,
}

#[pymethods]
impl MagneticField {
    #[new]
    fn new(id: String, b_vector: Vec<f64>, region_type: String) -> Self {
        MagneticField {
            id,
            b_vector,
            region_type,
        }
    }
}
