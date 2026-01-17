//! Vector mathematics for electromagnetic calculations

use nalgebra::Vector3;
use pyo3::prelude::*;
use pyo3::types::PyList;

/// Calculate cross product of two 3D vectors
///
/// # Arguments
/// * `a` - First vector as [x, y, z]
/// * `b` - Second vector as [x, y, z]
///
/// # Returns
/// Cross product a × b as [x, y, z]
#[pyfunction]
pub fn cross_product(a: &Bound<'_, PyList>, b: &Bound<'_, PyList>) -> PyResult<Vec<f64>> {
    let a_vec = Vector3::new(
        a.get_item(0)?.extract()?,
        a.get_item(1)?.extract()?,
        a.get_item(2)?.extract()?,
    );
    let b_vec = Vector3::new(
        b.get_item(0)?.extract()?,
        b.get_item(1)?.extract()?,
        b.get_item(2)?.extract()?,
    );
    let result = a_vec.cross(&b_vec);
    Ok(vec![result.x, result.y, result.z])
}
