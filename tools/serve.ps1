# Local preview without Node: serves the game on localhost only. three.js comes from jsDelivr at the version the build uses.
param([int]$Port = 8123)
$root = Split-Path $PSScriptRoot -Parent
$assets = Join-Path $root 'app\src\main\assets'
$three = ([IO.File]::ReadAllText("$root\package.json") | ConvertFrom-Json).dependencies.three
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.mp3' = 'audio/mpeg' }
$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
"Serving on http://localhost:$Port/"
while ($listener.IsListening) {
  $c = $listener.GetContext(); $r = $c.Response
  try {
    $path = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath); if ($path -eq '/') { $path = '/index.html' }
    $r.Headers['Cache-Control'] = 'no-store'
    if ($path.StartsWith('/vendor/')) { $r.Redirect("https://cdn.jsdelivr.net/npm/three@$three/" + $path.Substring(8)); continue }
    $base = if ($path.StartsWith('/tests/')) { $root } else { $assets }
    if ($path -eq '/web.html') { $base = $root; $path = '/web/index.html' } # The private web copy's page, with the same game code.
    $file = [IO.Path]::GetFullPath((Join-Path $base $path.TrimStart('/')))
    if (-not $file.StartsWith($base + '\') -or -not (Test-Path -LiteralPath $file -PathType Leaf)) { $r.StatusCode = 404; continue }
    $bytes = [IO.File]::ReadAllBytes($file)
    if ($path -eq '/index.html') { $bytes = [Text.Encoding]::UTF8.GetBytes([Text.Encoding]::UTF8.GetString($bytes).Replace("script-src 'self'", "script-src 'self' https://cdn.jsdelivr.net")) }
    $type = $types[[IO.Path]::GetExtension($file)]; if ($type) { $r.ContentType = $type }
    if ($c.Request.HttpMethod -ne 'HEAD') { $r.OutputStream.Write($bytes, 0, $bytes.Length) }
  } catch { "$path $($_.Exception.Message)" } finally { try { $r.Close() } catch {} }
}
