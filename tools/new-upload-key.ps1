# Creates the Play upload key on this PC, outside the repository. Run it once and back up the folder it prints.
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:USERPROFILE '.pawprint-signing'
if (Test-Path "$dir\upload.p12") { throw "A key already exists in $dir. Nothing was changed." }
New-Item -ItemType Directory -Force $dir | Out-Null
icacls $dir /inheritance:r /grant:r "$($env:USERNAME):(OI)(CI)F" | Out-Null
$bytes = New-Object byte[] 24
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$password = [Convert]::ToBase64String($bytes).Replace('+', 'A').Replace('/', 'B')
$options = @{
  Subject = 'CN=BM Tech Studios'; FriendlyName = 'pawprint-upload'; Type = 'Custom'; KeyAlgorithm = 'RSA'; KeyLength = 4096
  HashAlgorithm = 'SHA256'; KeyExportPolicy = 'Exportable'; CertStoreLocation = 'Cert:\CurrentUser\My'; NotAfter = (Get-Date).AddYears(30)
}
$cert = New-SelfSignedCertificate @options
try { Export-PfxCertificate -Cert $cert -FilePath "$dir\upload.p12" -Password (ConvertTo-SecureString $password -AsPlainText -Force) -CryptoAlgorithmOption AES256_SHA256 | Out-Null }
finally { Remove-Item "Cert:\CurrentUser\My\$($cert.Thumbprint)" -DeleteKey }
[IO.File]::WriteAllText("$dir\password.txt", $password)
[IO.File]::WriteAllText("$dir\upload.base64.txt", [Convert]::ToBase64String([IO.File]::ReadAllBytes("$dir\upload.p12")))
"Key created in $dir. Back this folder up and never commit it."
