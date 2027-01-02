cmake_minimum_required(VERSION 3.24)
project(PawprintKingdom LANGUAGES C CXX)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

# raylib 6.2 (zlib licence). -DFETCHCONTENT_SOURCE_DIR_RAYLIB=<folder> uses a copy that is already on the computer.
include(FetchContent)
if(ANDROID)
  set(PLATFORM Android CACHE STRING "" FORCE)
  set(OPENGL_VERSION "ES 3.0" CACHE STRING "" FORCE)
  set(RAYLIB_PATCH PATCH_COMMAND ${CMAKE_COMMAND} -P ${CMAKE_CURRENT_SOURCE_DIR}/android/tools/raylib-es3.cmake)
endif()
if(EMSCRIPTEN) # The browser version. It needs WebGL 2, which is the same as OpenGL ES 3.
  set(PLATFORM Web CACHE STRING "" FORCE)
  set(GRAPHICS GRAPHICS_API_OPENGL_ES3 CACHE STRING "" FORCE)
endif()
set(BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
FetchContent_Declare(raylib URL https://github.com/raysan5/raylib/archive/refs/tags/6.2.zip
  URL_HASH SHA256=7a0bc2d6ad385f244fac2947f9584520b654fb4fb7d6575856247f323cecb63a
  ${RAYLIB_PATCH})
FetchContent_MakeAvailable(raylib)
if(EMSCRIPTEN) # The page also needs the small files the game saves. raylib's own list would come last and win, so it is made longer.
  get_target_property(options raylib INTERFACE_LINK_OPTIONS)
  string(REPLACE "EXPORTED_RUNTIME_METHODS=ccall" "EXPORTED_RUNTIME_METHODS=ccall,FS,HEAPF32,HEAPU8" options "${options}")
  set_target_properties(raylib PROPERTIES INTERFACE_LINK_OPTIONS "${options}")
endif()

file(GLOB GAME_SOURCES CONFIGURE_DEPENDS src/*.cpp)
if(ANDROID)
  add_library(pawprint SHARED ${GAME_SOURCES}) # Android opens the game as a library.
  target_include_directories(pawprint SYSTEM PRIVATE ${ANDROID_NDK}/sources/android/native_app_glue)
  target_link_options(pawprint PRIVATE -u ANativeActivity_onCreate)
  target_link_libraries(pawprint PRIVATE GLESv3 android log)
else()
  add_executable(pawprint ${GAME_SOURCES})
endif()
target_link_libraries(pawprint PRIVATE raylib)
get_target_property(RAYLIB_HEADERS raylib INTERFACE_INCLUDE_DIRECTORIES)
target_include_directories(pawprint SYSTEM PRIVATE ${RAYLIB_HEADERS})
target_compile_options(pawprint PRIVATE -Wall -Wextra)
if(WIN32)
  target_link_options(pawprint PRIVATE -static)
endif()
if(EMSCRIPTEN)
  set(WEB ${CMAKE_CURRENT_SOURCE_DIR}/web)
  find_program(GZIP gzip REQUIRED) # The finished bodies are kept packed in the project.
  execute_process(COMMAND ${GZIP} -dc ${WEB}/skins.bin.gz OUTPUT_FILE ${CMAKE_CURRENT_BINARY_DIR}/skins.bin COMMAND_ERROR_IS_FATAL ANY)
  set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS ${WEB}/skins.bin.gz)
  # Only main() waits for the next picture, and everything that waits is called directly. So calls through pointers never have to be able to wait, which keeps the game fast.
  target_link_options(pawprint PRIVATE -sASYNCIFY -sASYNCIFY_IGNORE_INDIRECT -sASYNCIFY_STACK_SIZE=1048576 -sSTACK_SIZE=8388608 -sINITIAL_MEMORY=268435456 -sALLOW_MEMORY_GROWTH -sENVIRONMENT=web
    -sEXPORTED_FUNCTIONS=_main,_webFinger,_malloc,_free "SHELL:--preload-file ${CMAKE_CURRENT_SOURCE_DIR}/assets@/assets" "SHELL:--preload-file ${CMAKE_CURRENT_BINARY_DIR}/skins.bin@/assets/skins.bin")
  add_custom_command(TARGET pawprint POST_BUILD COMMAND ${CMAKE_COMMAND} -E copy ${WEB}/index.html ${WEB}/page.css ${WEB}/page.js $<TARGET_FILE_DIR:pawprint>)
  # The page unpacks the files of the game itself, because not every web host sends them packed.
  add_custom_command(TARGET pawprint POST_BUILD COMMAND ${GZIP} -9 -k -f -n pawprint.data WORKING_DIRECTORY $<TARGET_FILE_DIR:pawprint>)
elseif(NOT ANDROID)
add_custom_command(TARGET pawprint POST_BUILD COMMAND ${CMAKE_COMMAND} -E copy_directory ${CMAKE_CURRENT_SOURCE_DIR}/assets $<TARGET_FILE_DIR:pawprint>/assets)
# A small program for checking how the characters look. Not part of the game.
add_executable(look EXCLUDE_FROM_ALL tools/look.cpp src/gfx.cpp src/rig.cpp src/skin.cpp src/heroes.cpp src/foes.cpp)
target_link_libraries(look PRIVATE raylib)
target_include_directories(look SYSTEM PRIVATE ${RAYLIB_HEADERS})
target_include_directories(look SYSTEM PRIVATE ${raylib_SOURCE_DIR}/examples/core) # For saving moving pictures.
target_compile_options(look PRIVATE -Wall -Wextra)
if(WIN32)
  target_link_options(look PRIVATE -static)
endif()
endif()
