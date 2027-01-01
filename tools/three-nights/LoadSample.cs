// Short diagnostic for CPU spikes during a test run. No private window names,
// file paths or command lines are inspected. Only aggregate CPU time for known
// groups is recorded. No process is ever stopped, reprioritised or limited.
using System;
using System.IO;
using System.Diagnostics;
using System.Threading;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Globalization;
class LoadSample {
 [DllImport("kernel32.dll")] static extern bool GetSystemTimes(out long idle,out long kernel,out long user);
 static long prevIdle,prevAll;
 static double SystemUse(){
   long idle,kernel,user;
   if(!GetSystemTimes(out idle,out kernel,out user))throw new Exception("System CPU unavailable");
   long all=kernel+user,elapsed=all-prevAll;
   double use=100.0*(elapsed-(idle-prevIdle))/Math.Max(1,elapsed);
   prevIdle=idle;prevAll=all;return use;
 }
 static int Category(string s) {
   s=s.ToLowerInvariant();
   switch(s){
     case "codex": case "codex-app-server":case "t3": case "t3code": case "t3 code": case "t3-code": return 0;
     case "node":case "bun":case "esbuild": return 1;
     case "powershell":case "pwsh":case "git":case "rg":case "cmd":case "conhost":case "limit":return 2;
     case "chrome":case "chromium":case "chrome-headless-shell":case "msedge":case "msedgewebview2":return 3;
     case "ffmpeg":case "ffprobe":case "python":case "python3":return 4;
     case "searchindexer":case "searchprotocolhost":case "searchfilterhost":case "msmpeng":case "system":case "dwm":case "svchost":return 5;
     case "loadsample":return 6;
   }
   return -1;
 }
 static int Main(string[] args) {
  int seconds=args.Length>0?Math.Min(1200,Math.Max(1,int.Parse(args[0]))):300;
  var me=Process.GetCurrentProcess();
  me.PriorityClass=ProcessPriorityClass.BelowNormal;
  if((me.ProcessorAffinity.ToInt64()&128)!=0)me.ProcessorAffinity=new IntPtr(128);
  var file=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"logs","groups-"+me.Id+".csv");
  var prev=new Dictionary<int,long>();long tick=0;
  var clock=Stopwatch.StartNew();var last=clock.Elapsed;
  double high=0;int overt=0,recorded=0;
  using(var log=new StreamWriter(file)){
   log.WriteLine("utc,system,editor,node,shell,browser,media,services,monitor,unattributed");
   while(clock.Elapsed.TotalSeconds<seconds) {
     var map=new Dictionary<int,long>();var totals=new long[7];
     double system=SystemUse();var now=clock.Elapsed.Ticks;
     foreach(var p in Process.GetProcesses()){
       try{
         int n=Category(p.ProcessName);
         if(n<0)continue;
         long t=p.TotalProcessorTime.Ticks,before;
         map[p.Id]=t;
         if(prev.TryGetValue(p.Id,out before)&&t>=before)totals[n]+=t-before;
       }catch(System.ComponentModel.Win32Exception){}catch(InvalidOperationException){}finally{p.Dispose();}
     }
     if(tick>0) {
       ++recorded;high=Math.Max(system,high);if(system>=80)++overt;
       if(system>=44||clock.Elapsed.TotalSeconds-last.TotalSeconds>=5){
        double unit=100.0/((now-tick)*Environment.ProcessorCount),count=0;
        log.Write("{0:o},{1:0.0}",DateTime.UtcNow,system);
        foreach(long x in totals){
         count+=unit*x;
         log.Write(",{0:0.0}",unit*x);
        }
        log.WriteLine(",{0:0.0}",Math.Max(0,system-count));
        log.Flush();last=clock.Elapsed;
       }
     }
     tick=now;prev=map;
     Thread.Sleep(248);
   }
  }
  Console.WriteLine("Samples {0}, peak {1:0.0}, at least 80% {2}, {3}",recorded,high,overt,file);
  return 0;
 }
}
