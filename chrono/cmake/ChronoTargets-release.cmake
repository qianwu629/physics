#----------------------------------------------------------------
# Generated CMake target import file for configuration "Release".
#----------------------------------------------------------------

# Commands may need to know the format version.
set(CMAKE_IMPORT_FILE_VERSION 1)

# Import target "Chrono::Chrono_core" for configuration "Release"
set_property(TARGET Chrono::Chrono_core APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_core PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_core.lib"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_core.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_core )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_core "${_IMPORT_PREFIX}/lib/Chrono_core.lib" "${_IMPORT_PREFIX}/bin/Chrono_core.dll" )

# Import target "Chrono::Chrono_pardisomkl" for configuration "Release"
set_property(TARGET Chrono::Chrono_pardisomkl APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_pardisomkl PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_pardisomkl.lib"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_pardisomkl.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_pardisomkl )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_pardisomkl "${_IMPORT_PREFIX}/lib/Chrono_pardisomkl.lib" "${_IMPORT_PREFIX}/bin/Chrono_pardisomkl.dll" )

# Import target "Chrono::yaml-cpp" for configuration "Release"
set_property(TARGET Chrono::yaml-cpp APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::yaml-cpp PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/yaml-cpp.lib"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/yaml-cpp.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::yaml-cpp )
list(APPEND _cmake_import_check_files_for_Chrono::yaml-cpp "${_IMPORT_PREFIX}/lib/yaml-cpp.lib" "${_IMPORT_PREFIX}/bin/yaml-cpp.dll" )

# Import target "Chrono::Chrono_parsers" for configuration "Release"
set_property(TARGET Chrono::Chrono_parsers APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_parsers PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_parsers.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core;Chrono::Chrono_pardisomkl;Chrono::Chrono_fsi;Chrono::Chrono_fsisph;Chrono::Chrono_fsisph_vsg;Chrono::Chrono_vehicle;Chrono::Chrono_vsg;Python3::Python"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_parsers.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_parsers )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_parsers "${_IMPORT_PREFIX}/lib/Chrono_parsers.lib" "${_IMPORT_PREFIX}/bin/Chrono_parsers.dll" )

# Import target "Chrono::Chrono_irrlicht" for configuration "Release"
set_property(TARGET Chrono::Chrono_irrlicht APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_irrlicht PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_irrlicht.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_irrlicht.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_irrlicht )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_irrlicht "${_IMPORT_PREFIX}/lib/Chrono_irrlicht.lib" "${_IMPORT_PREFIX}/bin/Chrono_irrlicht.dll" )

# Import target "Chrono::Chrono_vsg" for configuration "Release"
set_property(TARGET Chrono::Chrono_vsg APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_vsg PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_vsg.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_vsg.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_vsg )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_vsg "${_IMPORT_PREFIX}/lib/Chrono_vsg.lib" "${_IMPORT_PREFIX}/bin/Chrono_vsg.dll" )

# Import target "Chrono::Chrono_fmi" for configuration "Release"
set_property(TARGET Chrono::Chrono_fmi APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_fmi PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_fmi.lib"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_fmi.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_fmi )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_fmi "${_IMPORT_PREFIX}/lib/Chrono_fmi.lib" "${_IMPORT_PREFIX}/bin/Chrono_fmi.dll" )

# Import target "Chrono::Chrono_cascade" for configuration "Release"
set_property(TARGET Chrono::Chrono_cascade APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_cascade PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_cascade.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core;Chrono::Chrono_irrlicht"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_cascade.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_cascade )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_cascade "${_IMPORT_PREFIX}/lib/Chrono_cascade.lib" "${_IMPORT_PREFIX}/bin/Chrono_cascade.dll" )

# Import target "Chrono::Chrono_modal" for configuration "Release"
set_property(TARGET Chrono::Chrono_modal APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_modal PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_modal.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_modal.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_modal )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_modal "${_IMPORT_PREFIX}/lib/Chrono_modal.lib" "${_IMPORT_PREFIX}/bin/Chrono_modal.dll" )

# Import target "Chrono::Chrono_postprocess" for configuration "Release"
set_property(TARGET Chrono::Chrono_postprocess APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_postprocess PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_postprocess.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_postprocess.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_postprocess )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_postprocess "${_IMPORT_PREFIX}/lib/Chrono_postprocess.lib" "${_IMPORT_PREFIX}/bin/Chrono_postprocess.dll" )

# Import target "Chrono::Chrono_peridynamics" for configuration "Release"
set_property(TARGET Chrono::Chrono_peridynamics APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_peridynamics PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_peridynamics.lib"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_peridynamics.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_peridynamics )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_peridynamics "${_IMPORT_PREFIX}/lib/Chrono_peridynamics.lib" "${_IMPORT_PREFIX}/bin/Chrono_peridynamics.dll" )

# Import target "Chrono::Chrono_multicore" for configuration "Release"
set_property(TARGET Chrono::Chrono_multicore APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_multicore PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_multicore.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_multicore.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_multicore )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_multicore "${_IMPORT_PREFIX}/lib/Chrono_multicore.lib" "${_IMPORT_PREFIX}/bin/Chrono_multicore.dll" )

# Import target "Chrono::Chrono_fsi" for configuration "Release"
set_property(TARGET Chrono::Chrono_fsi APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_fsi PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_fsi.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_fsi.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_fsi )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_fsi "${_IMPORT_PREFIX}/lib/Chrono_fsi.lib" "${_IMPORT_PREFIX}/bin/Chrono_fsi.dll" )

# Import target "Chrono::Chrono_fsisph" for configuration "Release"
set_property(TARGET Chrono::Chrono_fsisph APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_fsisph PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_fsisph.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_fsisph.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_fsisph )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_fsisph "${_IMPORT_PREFIX}/lib/Chrono_fsisph.lib" "${_IMPORT_PREFIX}/bin/Chrono_fsisph.dll" )

# Import target "Chrono::Chrono_fsisph_vsg" for configuration "Release"
set_property(TARGET Chrono::Chrono_fsisph_vsg APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_fsisph_vsg PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_fsisph_vsg.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core;Chrono::Chrono_fsisph"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_fsisph_vsg.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_fsisph_vsg )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_fsisph_vsg "${_IMPORT_PREFIX}/lib/Chrono_fsisph_vsg.lib" "${_IMPORT_PREFIX}/bin/Chrono_fsisph_vsg.dll" )

# Import target "Chrono::Chrono_dem" for configuration "Release"
set_property(TARGET Chrono::Chrono_dem APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_dem PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_dem.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_dem.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_dem )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_dem "${_IMPORT_PREFIX}/lib/Chrono_dem.lib" "${_IMPORT_PREFIX}/bin/Chrono_dem.dll" )

# Import target "Chrono::Chrono_dem_vsg" for configuration "Release"
set_property(TARGET Chrono::Chrono_dem_vsg APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_dem_vsg PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_dem_vsg.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core;Chrono::Chrono_dem"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_dem_vsg.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_dem_vsg )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_dem_vsg "${_IMPORT_PREFIX}/lib/Chrono_dem_vsg.lib" "${_IMPORT_PREFIX}/bin/Chrono_dem_vsg.dll" )

# Import target "Chrono::Chrono_vehicle" for configuration "Release"
set_property(TARGET Chrono::Chrono_vehicle APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_vehicle PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_vehicle.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_fsisph"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_vehicle.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_vehicle )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_vehicle "${_IMPORT_PREFIX}/lib/Chrono_vehicle.lib" "${_IMPORT_PREFIX}/bin/Chrono_vehicle.dll" )

# Import target "Chrono::Chrono_vehicle_irrlicht" for configuration "Release"
set_property(TARGET Chrono::Chrono_vehicle_irrlicht APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_vehicle_irrlicht PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_vehicle_irrlicht.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core;Chrono::Chrono_vehicle"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_vehicle_irrlicht.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_vehicle_irrlicht )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_vehicle_irrlicht "${_IMPORT_PREFIX}/lib/Chrono_vehicle_irrlicht.lib" "${_IMPORT_PREFIX}/bin/Chrono_vehicle_irrlicht.dll" )

# Import target "Chrono::Chrono_vehicle_vsg" for configuration "Release"
set_property(TARGET Chrono::Chrono_vehicle_vsg APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_vehicle_vsg PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_vehicle_vsg.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core;Chrono::Chrono_vehicle"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_vehicle_vsg.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_vehicle_vsg )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_vehicle_vsg "${_IMPORT_PREFIX}/lib/Chrono_vehicle_vsg.lib" "${_IMPORT_PREFIX}/bin/Chrono_vehicle_vsg.dll" )

# Import target "Chrono::Chrono_vehicle_cosim" for configuration "Release"
set_property(TARGET Chrono::Chrono_vehicle_cosim APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_vehicle_cosim PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_vehicle_cosim.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_pardisomkl"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_vehicle_cosim.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_vehicle_cosim )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_vehicle_cosim "${_IMPORT_PREFIX}/lib/Chrono_vehicle_cosim.lib" "${_IMPORT_PREFIX}/bin/Chrono_vehicle_cosim.dll" )

# Import target "Chrono::ChronoModels_robot" for configuration "Release"
set_property(TARGET Chrono::ChronoModels_robot APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::ChronoModels_robot PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/ChronoModels_robot.lib"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/ChronoModels_robot.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::ChronoModels_robot )
list(APPEND _cmake_import_check_files_for_Chrono::ChronoModels_robot "${_IMPORT_PREFIX}/lib/ChronoModels_robot.lib" "${_IMPORT_PREFIX}/bin/ChronoModels_robot.dll" )

# Import target "Chrono::ChronoModels_vehicle" for configuration "Release"
set_property(TARGET Chrono::ChronoModels_vehicle APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::ChronoModels_vehicle PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/ChronoModels_vehicle.lib"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/ChronoModels_vehicle.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::ChronoModels_vehicle )
list(APPEND _cmake_import_check_files_for_Chrono::ChronoModels_vehicle "${_IMPORT_PREFIX}/lib/ChronoModels_vehicle.lib" "${_IMPORT_PREFIX}/bin/ChronoModels_vehicle.dll" )

# Import target "Chrono::Chrono_sensor" for configuration "Release"
set_property(TARGET Chrono::Chrono_sensor APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_sensor PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_sensor.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_core"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_sensor.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_sensor )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_sensor "${_IMPORT_PREFIX}/lib/Chrono_sensor.lib" "${_IMPORT_PREFIX}/bin/Chrono_sensor.dll" )

# Import target "Chrono::Chrono_synchrono" for configuration "Release"
set_property(TARGET Chrono::Chrono_synchrono APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_synchrono PROPERTIES
  IMPORTED_IMPLIB_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_synchrono.lib"
  IMPORTED_LINK_DEPENDENT_LIBRARIES_RELEASE "Chrono::Chrono_irrlicht;Chrono::Chrono_core;Chrono::ChronoModels_vehicle;Chrono::ChronoModels_robot"
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/Chrono_synchrono.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_synchrono )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_synchrono "${_IMPORT_PREFIX}/lib/Chrono_synchrono.lib" "${_IMPORT_PREFIX}/bin/Chrono_synchrono.dll" )

# Import target "Chrono::core" for configuration "Release"
set_property(TARGET Chrono::core APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::core PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_core.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::core )
list(APPEND _cmake_import_check_files_for_Chrono::core "${_IMPORT_PREFIX}/bin/pychrono/_core.pyd" )

# Import target "Chrono::fea" for configuration "Release"
set_property(TARGET Chrono::fea APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::fea PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_fea.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::fea )
list(APPEND _cmake_import_check_files_for_Chrono::fea "${_IMPORT_PREFIX}/bin/pychrono/_fea.pyd" )

# Import target "Chrono::postprocess" for configuration "Release"
set_property(TARGET Chrono::postprocess APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::postprocess PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_postprocess.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::postprocess )
list(APPEND _cmake_import_check_files_for_Chrono::postprocess "${_IMPORT_PREFIX}/bin/pychrono/_postprocess.pyd" )

# Import target "Chrono::vsg3d" for configuration "Release"
set_property(TARGET Chrono::vsg3d APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::vsg3d PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_vsg3d.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::vsg3d )
list(APPEND _cmake_import_check_files_for_Chrono::vsg3d "${_IMPORT_PREFIX}/bin/pychrono/_vsg3d.pyd" )

# Import target "Chrono::fsi" for configuration "Release"
set_property(TARGET Chrono::fsi APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::fsi PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_fsi.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::fsi )
list(APPEND _cmake_import_check_files_for_Chrono::fsi "${_IMPORT_PREFIX}/bin/pychrono/_fsi.pyd" )

# Import target "Chrono::irrlicht" for configuration "Release"
set_property(TARGET Chrono::irrlicht APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::irrlicht PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_irrlicht.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::irrlicht )
list(APPEND _cmake_import_check_files_for_Chrono::irrlicht "${_IMPORT_PREFIX}/bin/pychrono/_irrlicht.pyd" )

# Import target "Chrono::pardisomkl" for configuration "Release"
set_property(TARGET Chrono::pardisomkl APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::pardisomkl PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_pardisomkl.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::pardisomkl )
list(APPEND _cmake_import_check_files_for_Chrono::pardisomkl "${_IMPORT_PREFIX}/bin/pychrono/_pardisomkl.pyd" )

# Import target "Chrono::cascade" for configuration "Release"
set_property(TARGET Chrono::cascade APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::cascade PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_cascade.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::cascade )
list(APPEND _cmake_import_check_files_for_Chrono::cascade "${_IMPORT_PREFIX}/bin/pychrono/_cascade.pyd" )

# Import target "Chrono::vehicle" for configuration "Release"
set_property(TARGET Chrono::vehicle APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::vehicle PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_vehicle.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::vehicle )
list(APPEND _cmake_import_check_files_for_Chrono::vehicle "${_IMPORT_PREFIX}/bin/pychrono/_vehicle.pyd" )

# Import target "Chrono::sensor" for configuration "Release"
set_property(TARGET Chrono::sensor APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::sensor PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_sensor.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::sensor )
list(APPEND _cmake_import_check_files_for_Chrono::sensor "${_IMPORT_PREFIX}/bin/pychrono/_sensor.pyd" )

# Import target "Chrono::robot" for configuration "Release"
set_property(TARGET Chrono::robot APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::robot PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_robot.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::robot )
list(APPEND _cmake_import_check_files_for_Chrono::robot "${_IMPORT_PREFIX}/bin/pychrono/_robot.pyd" )

# Import target "Chrono::parsers" for configuration "Release"
set_property(TARGET Chrono::parsers APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::parsers PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/bin/pychrono/_parsers.pyd"
  )

list(APPEND _cmake_import_check_targets Chrono::parsers )
list(APPEND _cmake_import_check_files_for_Chrono::parsers "${_IMPORT_PREFIX}/bin/pychrono/_parsers.pyd" )

# Import target "Chrono::Chrono_csharp_core" for configuration "Release"
set_property(TARGET Chrono::Chrono_csharp_core APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_csharp_core PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_csharp_core.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_csharp_core )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_csharp_core "${_IMPORT_PREFIX}/lib/Chrono_csharp_core.dll" )

# Import target "Chrono::Chrono_csharp_postprocess" for configuration "Release"
set_property(TARGET Chrono::Chrono_csharp_postprocess APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_csharp_postprocess PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_csharp_postprocess.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_csharp_postprocess )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_csharp_postprocess "${_IMPORT_PREFIX}/lib/Chrono_csharp_postprocess.dll" )

# Import target "Chrono::Chrono_csharp_irrlicht" for configuration "Release"
set_property(TARGET Chrono::Chrono_csharp_irrlicht APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_csharp_irrlicht PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_csharp_irrlicht.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_csharp_irrlicht )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_csharp_irrlicht "${_IMPORT_PREFIX}/lib/Chrono_csharp_irrlicht.dll" )

# Import target "Chrono::Chrono_csharp_vsg" for configuration "Release"
set_property(TARGET Chrono::Chrono_csharp_vsg APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_csharp_vsg PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_csharp_vsg.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_csharp_vsg )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_csharp_vsg "${_IMPORT_PREFIX}/lib/Chrono_csharp_vsg.dll" )

# Import target "Chrono::Chrono_csharp_vehicle" for configuration "Release"
set_property(TARGET Chrono::Chrono_csharp_vehicle APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_csharp_vehicle PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_csharp_vehicle.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_csharp_vehicle )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_csharp_vehicle "${_IMPORT_PREFIX}/lib/Chrono_csharp_vehicle.dll" )

# Import target "Chrono::Chrono_csharp_sensor" for configuration "Release"
set_property(TARGET Chrono::Chrono_csharp_sensor APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_csharp_sensor PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_csharp_sensor.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_csharp_sensor )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_csharp_sensor "${_IMPORT_PREFIX}/lib/Chrono_csharp_sensor.dll" )

# Import target "Chrono::Chrono_csharp_robot" for configuration "Release"
set_property(TARGET Chrono::Chrono_csharp_robot APPEND PROPERTY IMPORTED_CONFIGURATIONS RELEASE)
set_target_properties(Chrono::Chrono_csharp_robot PROPERTIES
  IMPORTED_COMMON_LANGUAGE_RUNTIME_RELEASE ""
  IMPORTED_LOCATION_RELEASE "${_IMPORT_PREFIX}/lib/Chrono_csharp_robot.dll"
  )

list(APPEND _cmake_import_check_targets Chrono::Chrono_csharp_robot )
list(APPEND _cmake_import_check_files_for_Chrono::Chrono_csharp_robot "${_IMPORT_PREFIX}/lib/Chrono_csharp_robot.dll" )

# Commands beyond this point should not need to know the version.
set(CMAKE_IMPORT_FILE_VERSION)
