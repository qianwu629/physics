// =============================================================================
// PROJECT CHRONO - http://projectchrono.org
//
// Copyright (c) 2019 projectchrono.org
// All rights reserved.
//
// Use of this source code is governed by a BSD-style license that can be found
// in the LICENSE file at the top level of the distribution and at
// http://projectchrono.org/license-chrono.txt.
//
// =============================================================================
// Authors: Asher Elmquist
// =============================================================================
//
// Chrono-Sensor configuration header file
//
// Automatically created during CMake configuration.
//
// =============================================================================

#ifndef CH_CONFIG_SENSOR_H
#define CH_CONFIG_SENSOR_H

// Include main Chrono configuration  header
#include "chrono/ChConfig.h"

/// Location of shaders
#define CHRONO_SENSOR_SHADER_DIR "C:/gitlab/builds/chrono/chrono_install_win64/sensor_shaders"

/// passing lists from cmake to c++ when using NVRTC for runtime compilation of RT Programs
#define CUDA_NVRTC_INCLUDE_LIST  \
  "C:/ProgramData/NVIDIA Corporation/OptiX SDK 7.7.0/include", \
  "C:/ProgramData/NVIDIA Corporation/OptiX SDK 7.7.0/include/optixu", \
  "C:/Program Files/NVIDIA GPU Computing Toolkit/CUDA/v12.8/include", \
  "C:/gitlab/builds/chrono/src/chrono_sensor/optix/shaders", \
  "C:/gitlab/builds/chrono/chrono_install_win64/include", \
  "C:/gitlab/builds/chrono/src", \
  0,
#define CUDA_NVRTC_FLAG_LIST  \
  "-use_fast_math", \
  "-std=c++11", \
  "-default-device", \
  "-rdc", \
  "true", \
  "-D__x86_64", \
  0,

#endif
