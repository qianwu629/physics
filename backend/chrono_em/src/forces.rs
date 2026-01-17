//! Electromagnetic force calculations

use nalgebra::Vector3;
use pyo3::prelude::*;
use pyo3::types::PyList;

/// Calculate electric field force: F = qE
///
/// # Arguments
/// * `charge` - Electric charge (C)
/// * `efield` - Electric field vector as [x, y, z] (N/C or V/m)
///
/// # Returns
/// Force vector as [x, y, z] (N)
#[pyfunction]
pub fn calc_efield_force(charge: f64, efield: &Bound<'_, PyList>) -> PyResult<Vec<f64>> {
    let e_vec = Vector3::new(
        efield.get_item(0)?.extract()?,
        efield.get_item(1)?.extract()?,
        efield.get_item(2)?.extract()?,
    );
    let result = e_vec * charge;
    Ok(vec![result.x, result.y, result.z])
}

/// Calculate magnetic field force (Lorentz force): F = q(v × B)
///
/// # Arguments
/// * `charge` - Electric charge (C)
/// * `velocity` - Velocity vector as [x, y, z] (m/s)
/// * `bfield` - Magnetic field vector as [x, y, z] (T)
///
/// # Returns
/// Force vector as [x, y, z] (N)
#[pyfunction]
pub fn calc_bfield_force(
    charge: f64,
    velocity: &Bound<'_, PyList>,
    bfield: &Bound<'_, PyList>,
) -> PyResult<Vec<f64>> {
    let v_vec = Vector3::new(
        velocity.get_item(0)?.extract()?,
        velocity.get_item(1)?.extract()?,
        velocity.get_item(2)?.extract()?,
    );
    let b_vec = Vector3::new(
        bfield.get_item(0)?.extract()?,
        bfield.get_item(1)?.extract()?,
        bfield.get_item(2)?.extract()?,
    );
    let v_cross_b = v_vec.cross(&b_vec);
    let result = v_cross_b * charge;
    Ok(vec![result.x, result.y, result.z])
}

/// Calculate total Lorentz force: F = q(E + v × B)
///
/// # Arguments
/// * `charge` - Electric charge (C)
/// * `velocity` - Velocity vector as [x, y, z] (m/s)
/// * `efield` - Electric field vector as [x, y, z] (N/C or V/m)
/// * `bfield` - Magnetic field vector as [x, y, z] (T)
///
/// # Returns
/// Total force vector as [x, y, z] (N)
#[pyfunction]
pub fn calc_lorentz_force(
    charge: f64,
    velocity: &Bound<'_, PyList>,
    efield: &Bound<'_, PyList>,
    bfield: &Bound<'_, PyList>,
) -> PyResult<Vec<f64>> {
    let v_vec = Vector3::new(
        velocity.get_item(0)?.extract()?,
        velocity.get_item(1)?.extract()?,
        velocity.get_item(2)?.extract()?,
    );
    let e_vec = Vector3::new(
        efield.get_item(0)?.extract()?,
        efield.get_item(1)?.extract()?,
        efield.get_item(2)?.extract()?,
    );
    let b_vec = Vector3::new(
        bfield.get_item(0)?.extract()?,
        bfield.get_item(1)?.extract()?,
        bfield.get_item(2)?.extract()?,
    );
    let f_e = e_vec * charge;
    let f_m = v_vec.cross(&b_vec) * charge;
    let result = f_e + f_m;
    Ok(vec![result.x, result.y, result.z])
}
