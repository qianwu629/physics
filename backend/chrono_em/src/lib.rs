//! Chrono EM - Electromagnetic Field Physics Calculations
//!
//! This library provides high-performance electromagnetic field
//! force calculations for the Chrono physics engine.

use pyo3::prelude::*;

// Module declarations
mod math;
mod forces;
mod fields;

// Python module definition
#[pymodule]
fn chrono_em(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_class::<fields::ElectricField>()?;
    m.add_class::<fields::MagneticField>()?;
    m.add_function(wrap_pyfunction!(math::cross_product, m)?)?;
    m.add_function(wrap_pyfunction!(forces::calc_efield_force, m)?)?;
    m.add_function(wrap_pyfunction!(forces::calc_bfield_force, m)?)?;
    m.add_function(wrap_pyfunction!(forces::calc_lorentz_force, m)?)?;
    Ok(())
}
