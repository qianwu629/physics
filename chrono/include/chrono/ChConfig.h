// =============================================================================
// PROJECT CHRONO - http://projectchrono.org
//
// Copyright (c) 2014 projectchrono.org
// All rights reserved.
//
// Use of this source code is governed by a BSD-style license that can be found
// in the LICENSE file at the top level of the distribution and at
// http://projectchrono.org/license-chrono.txt.
//
// =============================================================================
// Authors: Radu Serban
// =============================================================================
//
// Chrono configuration header file
//
// Automatically created during CMake configuration.
//
// =============================================================================

#ifndef CH_CONFIG_H
#define CH_CONFIG_H

// -----------------------------------------------------------------------------
// Macros specifying enabled Chrono modules
// -----------------------------------------------------------------------------

// If module CASCADE was enabled, define CHRONO_CASCADE
#define CHRONO_CASCADE

// If module IRRLICHT was enabled, define CHRONO_IRRLICHT
#define CHRONO_IRRLICHT

// If module VSG was enabled, define CHRONO_VSG
#define CHRONO_VSG

// If module MATLAB was enabled, define CHRONO_MATLAB
#undef CHRONO_MATLAB

// If module PARDISO_MKL was enabled, define CHRONO_PARDISO_MKL
#define CHRONO_PARDISO_MKL

// If module MUMPS was enabled, define CHRONO_MUMPS
#undef CHRONO_MUMPS

// If module PARSERS was enabled, define CHRONO_PARSERS
#define CHRONO_PARSERS

// If module MULTICORE was enabled, define CHRONO_MULTICORE
#define CHRONO_MULTICORE

// If module POSTPROCESS was enabled, define CHRONO_POSTPROCESS
#define CHRONO_POSTPROCESS

// If module PYTHON was enabled, define CHRONO_PYTHON
#define CHRONO_PYTHON

// If module VEHICLE was enabled, define CHRONO_VEHICLE
#define CHRONO_VEHICLE

// If module FSI was enabled, define CHRONO_FSI
#define CHRONO_FSI

// If module DEM was enabled, define CHRONO_DEM
#define CHRONO_DEM

// If module SYNCHRONO was enabled, define CHRONO_SYNCHRONO
#define CHRONO_SYNCHRONO

// If module SENSOR was enabled, define CHRONO_SENSOR
#define CHRONO_SENSOR

// If module ROS was enabled, define CHRONO_ROS
#undef CHRONO_ROS

// If module MODAL was enabled, define CHRONO_MODAL
#define CHRONO_MODAL

// If module FMI was enabled, define CHRONO_FMI
#define CHRONO_FMI

// -----------------------------------------------------------------------------
// C++ standard support
// -----------------------------------------------------------------------------

// If Chrono was built with C++17 support, define CHRONO_HAS_CXX17
#define CHRONO_HAS_CXX17

// -----------------------------------------------------------------------------
// OpenMP settings
// -----------------------------------------------------------------------------

// If OpenMP is found the following define is set
//   #define CHRONO_OMP_FOUND
// Set the highest OpenMP version supported, one of:
//   #define CHRONO_OMP_VERSION "2.0"
//   #define CHRONO_OMP_VERSION "3.0"
//   #define CHRONO_OMP_VERSION "4.0"
// and define one or more of the following, as appropriate
//   #define CHRONO_OMP_20
//   #define CHRONO_OMP_30
//   #define CHRONO_OMP_40
#define CHRONO_OMP_FOUND
#define CHRONO_OMP_VERSION "4.0"
#define CHRONO_OMP_20
#define CHRONO_OMP_30
#define CHRONO_OMP_40

// If OpenMP support was enabled, define CHRONO_OPENMP_ENABLED
#define CHRONO_OPENMP_ENABLED

// -----------------------------------------------------------------------------

// If SSE support was found, then
//   #define CHRONO_HAS_SSE
// and set the SSE level support, one of the following
//   #define CHRONO_SSE_LEVEL "1.0"
//   #define CHRONO_SSE_LEVEL "2.0"
//   #define CHRONO_SSE_LEVEL "3.0"
//   #define CHRONO_SSE_LEVEL "4.1"
//   #define CHRONO_SSE_LEVEL "4.2"
// and define one or more of the following, as appropriate
//   #define CHRONO_SSE_1.0
//   #define CHRONO_SSE_2.0
//   #define CHRONO_SSE_3.0
//   #define CHRONO_SSE_4.1
//   #define CHRONO_SSE_4.2

#define CHRONO_HAS_SSE
#define CHRONO_SSE_LEVEL "4.2"
#define CHRONO_SSE_1_0
#define CHRONO_SSE_2_0
#define CHRONO_SSE_3_0
#define CHRONO_SSE_4_1
#define CHRONO_SSE_4_2

// -----------------------------------------------------------------------------

// If AVX support was found, then
//   #define CHRONO_HAS_AVX
// and set the SSE level support, one of the following
//   #define CHRONO_AVX_LEVEL "1.0"
//   #define CHRONO_AVX_LEVEL "2.0"
// and define one or more of the following, as appropriate
//   #define CHRONO_AVX_1.0
//   #define CHRONO_AVX_2.0

#define CHRONO_HAS_AVX
#define CHRONO_AVX_LEVEL "2.0"

#define CHRONO_AVX_2_0

// -----------------------------------------------------------------------------

// If NEON support was found, then
//   #define CHRONO_HAS_NEON



// -----------------------------------------------------------------------------

// If FMA support was found, then
//   #define CHRONO_HAS_FMA



// -----------------------------------------------------------------------------

// Use SIMD if available

#define CHRONO_SIMD_ENABLED

// -----------------------------------------------------------------------------

// If HDF5 was found, then
//   #define CHRONO_HAS_HDF5

#define CHRONO_HAS_HDF5

// -----------------------------------------------------------------------------

// If CUDA is available, then
//   #define CHRONO_HAS_CUDA
//   #CHRONO_CUDA_VERSION

#define CHRONO_HAS_CUDA
#define CHRONO_CUDA_VERSION "12.8.93"

// If THRUST is available, then
//   #define CHRONO_HAS_THRUST
//   #CHRONO_THRUST_VERSION

#define CHRONO_HAS_THRUST
#define CHRONO_THRUST_VERSION "2.7.0"

// If CUDA is not available, force Thrust to always use the OMP backend
#ifndef CHRONO_HAS_CUDA
  #ifndef THRUST_DEVICE_SYSTEM
    #define THRUST_DEVICE_SYSTEM THRUST_DEVICE_SYSTEM_OMP
  #endif
#endif

// -----------------------------------------------------------------------------

// If Google Test and Benchmark are enabled and available, then
//   #define CHRONO_HAS_GTEST
//   #define CHRONO_HAS_GBENCHMARK

#define CHRONO_HAS_GTEST
#define CHRONO_HAS_GBENCHMARK

// -----------------------------------------------------------------------------

// If the Chrono multicore collision detection is available, define CHRONO_COLLISION
#define CHRONO_COLLISION

// Always use double in custom multicore collision detection
#define USE_COLLISION_DOUBLE

// -----------------------------------------------------------------------------
// Length of the path to the Chrono source directory
// -----------------------------------------------------------------------------

#define SOURCE_PATH_SIZE 28

#endif
