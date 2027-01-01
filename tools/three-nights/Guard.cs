// Windows local test runner. Place only this process and its descendants under a CPU quota.
// Usage: Guard <whole-machine percent 1..4> <executable> [arguments...]
using System;
using System.IO;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;
using System.Text;

class Guard {
 [StructLayout(LayoutKind.Sequential)] struct Quota {public uint flags, rate;}
 [DllImport("kernel32.dll",SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr attrs, string name);
 [StructLayout(LayoutKind.Sequential)] struct Limits {
   public long processTimeLimit,jobTimeLimit;
   public uint flags;
   public UIntPtr minWorking,maxWorking;
   public uint activeLimit;
   public UIntPtr affinity;
   public uint priority,scheduling;
 }
 [DllImport("kernel32.dll",SetLastError=true)]
 static extern bool SetInformationJobObject(IntPtr job, int kind, ref Limits limits, int size);
 [DllImport("kernel32.dll",SetLastError=true,CharSet=CharSet.Unicode)]
 static extern IntPtr OpenJobObject(uint access, bool inherit, string name);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetInformationJobObject(IntPtr job, int kind, ref Quota info, int size);
 [StructLayout(LayoutKind.Sequential)] struct Accounting {
   public long user,kernel,periodUser,periodKernel;
   public uint pageFaults,total,active,terminated;
 }
 [DllImport("kernel32.dll",SetLastError=true)]
 static extern bool QueryInformationJobObject(IntPtr job, int kind, out Accounting info, int size, IntPtr written);
 static long prevJob,prevTicks;
 static double JobCpu(IntPtr job){
   Accounting a;
   if(!QueryInformationJobObject(job,1,out a,Marshal.SizeOf(typeof(Accounting)),IntPtr.Zero))return -1;
   long sum=a.user+a.kernel,tick=Stopwatch.GetTimestamp(),elapsed=tick-prevTicks;
   double busy=prevTicks==0||elapsed<=0?0:100.0*(sum-prevJob)*Stopwatch.Frequency/(elapsed*10000000.0*Environment.ProcessorCount);
   prevTicks=tick;prevJob=sum;return busy;
 }
 [DllImport("kernel32.dll")] static extern bool GetSystemTimes(out long idle,out long kernel,out long user);
 static long prevIdle,prevBusy;
 static int Usage(){
   long i,k,u;
   if(!GetSystemTimes(out i,out k,out u)) throw new Exception("Cannot sample system CPU");
   long all=k+u-prevBusy,free=i-prevIdle; prevIdle=i; prevBusy=k+u;
   return all<=0?0:(int)Math.Round(100.0*(all-free)/all);
 }
 static string Quote(string s){
   var r=new StringBuilder("\""); int slashes=0;
   foreach(char c in s) {
     if(c=='\\') {slashes++;continue;}
     r.Append('\\',c=='"'?2*slashes+1:slashes); r.Append(c); slashes=0;
   }return r.Append('\\',2*slashes).Append('"').ToString();
 }
 static void Limit(IntPtr job, int rate){
   var q=new Quota {flags=5,rate=(uint)rate};
   if(!SetInformationJobObject(job,15,ref q,8)) throw new Exception("CPU quota failed: "+Marshal.GetLastWin32Error());
 }
 static int Worker(string[] args){
   var job=OpenJobObject(1,false,args[1]);
   if(job==IntPtr.Zero || !AssignProcessToJobObject(job,Process.GetCurrentProcess().Handle))
     throw new Exception("Cannot attach to CPU quota: "+Marshal.GetLastWin32Error());
   var line=new StringBuilder();
   for(int i=3;i<args.Length;i++) line.Append(Quote(args[i])).Append(' ');
   var child=Process.Start(new ProcessStartInfo(args[2],line.ToString()){
     UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true
   });
   var output=child.StandardOutput.BaseStream.CopyToAsync(Console.OpenStandardOutput());
   var errors=child.StandardError.BaseStream.CopyToAsync(Console.OpenStandardError());
   child.WaitForExit();
   System.Threading.Tasks.Task.WaitAll(output,errors);
   return child.ExitCode;
 }
 static int Main(string[] args) {
   if(args.Length>=3 && args[0]=="--worker")return Worker(args);
   int target;
   if(args.Length<2 || !int.TryParse(args[0],out target)||target<1||target>20) return 2;
   target=Math.Min(4,target);
   // Keep the sampler outside its children's job. If Chromium spends its
   // allowance, CPU measurement and feedback must still run on schedule.
   var name=@"Local\ThreeNightsJob"+Guid.NewGuid().ToString("N");
   var job=CreateJobObject(IntPtr.Zero,name);
   var me=Process.GetCurrentProcess(); me.PriorityClass=ProcessPriorityClass.BelowNormal;
   if(job==IntPtr.Zero)throw new Exception("Cannot create isolated job: "+Marshal.GetLastWin32Error());
   // One build or test at a time. The named mutex is released by
   // Windows if a Playwright run or its owning shell is interrupted.
   Mutex[] slots=new Mutex[1];
   for(int i=0;i<slots.Length;i++)slots[i]=new Mutex(false,@"Local\ThreeNightsCPU"+i);
   int slot;
   try {slot=WaitHandle.WaitAny(slots);}
   catch(AbandonedMutexException e){slot=e.MutexIndex;}
   // The rate cap is accounted over scheduler windows. Bound even short
   // worker bursts by pinning this launcher and its descendants to a small,
   // subset of cores. This never changes the user's own processes.
   long allowed=me.ProcessorAffinity.ToInt64();
   long window=0x14L;
   if((allowed & window)==window){
     var limits=new Limits{flags=16,affinity=new UIntPtr((ulong)window)};
     if(!SetInformationJobObject(job,2,ref limits,Marshal.SizeOf(typeof(Limits))))
       throw new Exception("Cannot pin worker cores: "+Marshal.GetLastWin32Error());
   }
   // One quiet reading can just be a gap between busy periods. Require
   // three in succession and leave headroom for unrelated desktop work.
   Usage(); int use=0, quiet=0;
   while(quiet<3){Thread.Sleep(185);use=Usage();quiet=use<23?quiet+1:0;}
   int rate=Math.Min(2,target)*100; Limit(job,rate); JobCpu(job);
   var line=new StringBuilder("--worker "+name+" ");
   for(int i=1;i<args.Length;i++) line.Append(Quote(args[i])).Append(' ');
   Environment.SetEnvironmentVariable("RAYON_NUM_THREADS","1");
   Environment.SetEnvironmentVariable("GOMAXPROCS","1");
   Environment.SetEnvironmentVariable("OMP_NUM_THREADS","1");
   bool trace=Environment.GetEnvironmentVariable("THREE_NIGHTS_TRACE")=="1";
   if(trace)Environment.SetEnvironmentVariable("THREE_NIGHTS_LOG",me.Id.ToString());
   var child=Process.Start(new ProcessStartInfo(me.MainModule.FileName,line.ToString()){UseShellExecute=false,CreateNoWindow=true, RedirectStandardOutput=true, RedirectStandardError=true});
   var outTask=child.StandardOutput.BaseStream.CopyToAsync(Console.OpenStandardOutput());
   var errTask=child.StandardError.BaseStream.CopyToAsync(Console.OpenStandardError());
   var logfile=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"logs","cpu-"+me.Id+".csv");
   int peak=use;double high=0;long lastLog=0;
   using(var log=new StreamWriter(logfile)){
     log.WriteLine("utc,total_cpu_pct,job_cap_pct,peak_pct,job_cpu_pct,peak_job_pct");
     do {
       // A sharp rise in host usage is typically unrelated to our pinned job.
       // Back off well before the desired maximum, then ease back slowly.
       int next=use>=46?10:use>=36?Math.Min(25,rate):use>=28?Math.Min(rate,Math.Max(50,rate/2)):
         use<22?Math.Min(rate+25,target*100):rate;
       if(next!=rate){Limit(job,next);rate=next;}
       peak=Math.Max(peak,use);
       double jobUse=JobCpu(job);high=Math.Max(high,jobUse);
       long now=Stopwatch.GetTimestamp();
       if(trace||now-lastLog>=Stopwatch.Frequency*2||use>=55){
         log.WriteLine("{0:o},{1},{2:0.##},{3},{4:0.##},{5:0.##}",DateTime.UtcNow,use,rate/100.0,peak,jobUse,high);
         lastLog=now;log.Flush();
       }
       if(child.WaitForExit(use>30?65:100))break;
       use=Usage();
     }while(true);
     double last=JobCpu(job);use=Usage();peak=Math.Max(peak,use);
     log.WriteLine("{0:o},{1},{2:0.##},{3},{4:0.##},{5:0.##}",DateTime.UtcNow,use,rate/100.0,peak,last,Math.Max(high,last));
   }
   System.Threading.Tasks.Task.WaitAll(outTask,errTask);
   slots[slot].ReleaseMutex();
   return child.ExitCode;
 }
}
