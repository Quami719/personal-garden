param([Parameter(Mandatory=$true)][int]$RootProcessId,[Parameter(Mandatory=$true)][string]$OutputFile,[Parameter(Mandatory=$true)][string]$StopFile,[int]$IntervalMs=750)
$ErrorActionPreference='Stop'
$gardenLogicalCores=[int](Get-CimInstance Win32_ComputerSystem).NumberOfLogicalProcessors
$gardenPrevious=@{}
$gardenPreviousTime=$null
$gardenEncoding=New-Object System.Text.UTF8Encoding($false)
while (-not (Test-Path -LiteralPath $StopFile)) {
    if (-not (Get-Process -Id $RootProcessId -ErrorAction SilentlyContinue)) { break }
    $gardenProcessRows=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId
    $gardenIds=New-Object 'System.Collections.Generic.HashSet[int]'
    [void]$gardenIds.Add($RootProcessId)
    do {
        $gardenAdded=$false
        foreach ($gardenRow in $gardenProcessRows) {
            if ($gardenIds.Contains([int]$gardenRow.ParentProcessId) -and $gardenIds.Add([int]$gardenRow.ProcessId)) { $gardenAdded=$true }
        }
    } while ($gardenAdded)
    $gardenNow=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $gardenCurrent=@{}
    $gardenNames=New-Object 'System.Collections.Generic.HashSet[string]'
    [double]$gardenPrivate=0
    [double]$gardenResident=0
    foreach ($gardenId in $gardenIds) {
        try {
            $gardenProcess=Get-Process -Id $gardenId -ErrorAction Stop
            $gardenCurrent[$gardenId]=[double]$gardenProcess.TotalProcessorTime.TotalSeconds
            [void]$gardenNames.Add($gardenProcess.ProcessName)
            $gardenPrivate+=[double]$gardenProcess.PrivateMemorySize64
            $gardenResident+=[double]$gardenProcess.WorkingSet64
        } catch { }
    }
    $gardenStable=($null -ne $gardenPreviousTime) -and ($gardenCurrent.Count -eq $gardenPrevious.Count)
    [double]$gardenDelta=0
    foreach ($gardenId in $gardenCurrent.Keys) {
        if (-not $gardenPrevious.ContainsKey($gardenId)) { $gardenStable=$false }
        else { $gardenChange=[double]$gardenCurrent[$gardenId]-[double]$gardenPrevious[$gardenId]; if ($gardenChange -gt 0) { $gardenDelta += $gardenChange } }
    }
    $gardenOneCore=$null
    $gardenMachine=$null
    if ($gardenStable -and ($gardenNow -gt $gardenPreviousTime)) {
        $gardenOneCore=$gardenDelta/(($gardenNow-$gardenPreviousTime)/1000)*100
        $gardenMachine=$gardenOneCore/$gardenLogicalCores
    }
    $gardenRecord=[ordered]@{timestampMs=$gardenNow;intervalMs=$(if($null -eq $gardenPreviousTime){$null}else{$gardenNow-$gardenPreviousTime});processCount=$gardenCurrent.Count;processNames=@($gardenNames);processSetStable=$gardenStable;privateCommitBytes=$gardenPrivate;residentWorkingSetSumBytes=$gardenResident;oneCoreCpuPercent=$gardenOneCore;machineCpuPercent=$gardenMachine;logicalProcessors=$gardenLogicalCores;samplerCpuSeconds=[double](Get-Process -Id $PID).TotalProcessorTime.TotalSeconds}
    [IO.File]::AppendAllText($OutputFile,(ConvertTo-Json -InputObject $gardenRecord -Compress)+[Environment]::NewLine,$gardenEncoding)
    $gardenPrevious=$gardenCurrent
    $gardenPreviousTime=$gardenNow
    Start-Sleep -Milliseconds $IntervalMs
}
