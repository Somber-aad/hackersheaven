$loginUrl = 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzUzMjMwNTE0ZDA0YjRmODRiZjA5ZmM5MWE4OGFlZmIyEgsSBxCH-Z2D1BQYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDc1NzE2NzgyMjUyMTU3NzcxNw&filename=&opi=89354086'
$landingUrl = 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzQ3MmQ1NjM5NjNiZTRkYWJhMjZmOWM1Mjg2NGY1ZTEyEgsSBxCH-Z2D1BQYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDc1NzE2NzgyMjUyMTU3NzcxNw&filename=&opi=89354086'
$dashboardUrl = 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzc5NjEyMmU0NGQzZDQ2MDZiOTJhOGZjYTE0ZjQwZTNhEgsSBxCH-Z2D1BQYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDc1NzE2NzgyMjUyMTU3NzcxNw&filename=&opi=89354086'
$judgeUrl = 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzIzYmNhZGY5MGU4NTQ1NjRiNTkyYmU0ZWVmMDg1MjY2EgsSBxCH-Z2D1BQYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDc1NzE2NzgyMjUyMTU3NzcxNw&filename=&opi=89354086'

New-Item -ItemType Directory -Force -Path .\tmp_html | Out-Null

Invoke-WebRequest -Uri $loginUrl -OutFile .\tmp_html\login.html
Invoke-WebRequest -Uri $landingUrl -OutFile .\tmp_html\landing.html
Invoke-WebRequest -Uri $dashboardUrl -OutFile .\tmp_html\dashboard.html
Invoke-WebRequest -Uri $judgeUrl -OutFile .\tmp_html\judge.html

Write-Output "Downloaded to tmp_html"
