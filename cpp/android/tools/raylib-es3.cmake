# The game draws with OpenGL ES 3, but the engine asks phones for version 2 of the drawing context. Some phones then really give version 2.
set(file "${CMAKE_CURRENT_SOURCE_DIR}/src/platforms/rcore_android.c")
file(READ "${file}" text)
string(REPLACE "EGL_CONTEXT_CLIENT_VERSION, 2" "EGL_CONTEXT_CLIENT_VERSION, 3" text "${text}")
if(NOT text MATCHES "EGL_CONTEXT_CLIENT_VERSION, 3")
  message(FATAL_ERROR "raylib has changed, look at this patch again")
endif()
file(WRITE "${file}" "${text}")
