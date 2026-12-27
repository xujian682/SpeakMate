using System;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Windows.Forms;
using System.Reflection;
using System.Text;
using System.Threading;
class Setup {
    [STAThread]
    static int Main(string[] args) {
        bool test = args.Length == 2 && args[0] == "--extract";
        string dest = test ? Path.GetFullPath(args[1]) : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "SpeakMate");
        string temp = dest + ".install-" + Guid.NewGuid().ToString("N");
        try {
            if (Directory.Exists(dest)) throw new IOException("目录已存在，请先关闭助手并将旧目录改名备份，再安装。\n" + dest);
            if (!test && MessageBox.Show("安装 SpeakMate 0.1.0 到以下位置？\n\n" + dest + "\n\n包含英语识别模型，需约 500 MB 可用空间。\n安装后需在 Chrome 手动加载扩展。","SpeakMate 安装",MessageBoxButtons.OKCancel) != DialogResult.OK) return 0;
            Directory.CreateDirectory(temp);
            using (Stream data = Assembly.GetExecutingAssembly().GetManifestResourceStream("bundle.zip"))
            using (ZipArchive zip = new ZipArchive(data, ZipArchiveMode.Read)) {
                int n=0;
                foreach (ZipArchiveEntry item in zip.Entries) {
                    string path=Path.GetFullPath(Path.Combine(temp,item.FullName));
                    if (!path.StartsWith(temp+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException();
                    Directory.CreateDirectory(Path.GetDirectoryName(path));
                    item.ExtractToFile(path);
                    if (++n%150==0) Console.Write("\rInstalling SpeakMate... {0}%   ",100*n/zip.Entries.Count);
                }
            }
            Directory.Move(temp,dest);
            if (!test) {
                string extension=Path.Combine(dest,"extension");
                string shortcut=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"SpeakMate.lnk");
                if(!File.Exists(shortcut)){
                    dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
                    dynamic link=shell.CreateShortcut(shortcut);
                    link.TargetPath=Path.Combine(dest,"SpeakMate.cmd");
                    link.WorkingDirectory=dest;
                    link.Save();
                }
                Process.Start("explorer.exe","\""+dest+"\"");
                MessageBox.Show("已安装。双击桌面 SpeakMate，等窗口显示 Ready。\n\n在 Chrome 地址栏输入 chrome://extensions，开启开发者模式，点击“加载已解压的扩展程序”，选择\n\n"+extension+"\n\n在练习网页打开扩展并填入自己的 DeepSeek API Key。","SpeakMate");
            }
            return 0;
        } catch(Exception e) {
            if(test) Console.Error.WriteLine(e.Message);
            else MessageBox.Show(e.Message,"SpeakMate 安装提示");
            return 1;
        }
    }
}
