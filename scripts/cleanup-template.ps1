# Dọn các trang demo mẫu không dùng từ template DropX Admin
# Giữ nguyên bộ components/ui, components/layout và BrandCredit theo giấy phép

$pathsToRemove = @(
  "app/(admin)/dashboard",
  "app/(admin)/app",
  "app/(admin)/components",
  "app/(admin)/modules",
  "app/(admin)/pages",
  "app/(admin)/utilities",
  "app/(admin)/layouts",
  "app/(admin)/errors",
  "app/(auth)/auth",
  "data/crm.ts",
  "data/ecommerce.ts",
  "data/lms.ts",
  "data/index.ts",
  "components/ui/credit-card.tsx",
  "components/ui/icon-grid.tsx",
  "types/modules.ts",
  "package-lock.json"
)

foreach ($path in $pathsToRemove) {
  if (Test-Path $path) {
    Remove-Item -Path $path -Recurse -Force
    Write-Host "Đã xóa: $path" -ForegroundColor Yellow
  }
}

Write-Host "Hoàn tất dọn gọn cấu trúc N-learning!" -ForegroundColor Green
