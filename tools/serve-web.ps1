# Shows the browser version of the new game on this computer only. Build it first, see cpp/CMakeLists.txt.
param([int]$Port = 8124, [string]$Folder = "$env:USERPROFILE\pawprint-tools\build-web", [switch]$Open)
$Folder = [IO.Path]::GetFullPath($Folder); $types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.wasm' = 'application/wasm'; '.gz' = 'application/octet-stream' }
$shown = 'index.html', 'page.css', 'page.js', 'pawprint.js', 'pawprint.wasm', 'pawprint.data.gz'
$listener = New-Object Net.HttpListener; $listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch { "The game is already being served."; if ($Open) { Start-Process "http://localhost:$Port/" }; exit }
"Serving on http://localhost:$Port/ . Close this window to stop."
if ($Open) { Start-Process "http://localhost:$Port/" }
while ($listener.IsListening) {
  $c = $listener.GetContext(); $r = $c.Response
  try {
    $name = $c.Request.Url.AbsolutePath.TrimStart('/'); if (-not $name) { $name = 'index.html' }; $r.Headers['Cache-Control'] = 'no-store'
    if ($shown -notcontains $name) { $r.StatusCode = 404; continue }
    $bytes = [IO.File]::ReadAllBytes((Join-Path $Folder $name)); $r.ContentType = $types[[IO.Path]::GetExtension($name)]; $r.ContentLength64 = $bytes.Length
    if ($c.Request.HttpMethod -ne 'HEAD') { $r.OutputStream.Write($bytes, 0, $bytes.Length) }
  } catch { "$name $($_.Exception.Message)" } finally { try { $r.Close() } catch {} }
}
