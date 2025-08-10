import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { CloudUpload, FileText, X, CheckCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { parseAdvancedCSV } from "@/lib/advanced-csv-parser";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

interface UploadedFile {
  file: File;
  progress: number;
  status: "uploading" | "processing" | "completed" | "error";
  error?: string;
}

export default function FileUploadZone() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (transactions: any[]) => {
      const response = await apiRequest("POST", "/api/transactions/bulk", transactions);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/categories"] });
      toast({
        title: "Success",
        description: "Transactions uploaded successfully!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to upload transactions. Please try again.",
        variant: "destructive",
      });
    },
  });

  const processFile = useCallback(async (file: File) => {
    const fileId = Math.random().toString(36).substr(2, 9);
    
    setUploadedFiles(prev => [...prev, {
      file,
      progress: 0,
      status: "uploading"
    }]);

    try {
      // Simulate upload progress
      for (let i = 0; i <= 100; i += 20) {
        await new Promise(resolve => setTimeout(resolve, 100));
        setUploadedFiles(prev => prev.map(f => 
          f.file === file ? { ...f, progress: i } : f
        ));
      }

      // Update status to processing
      setUploadedFiles(prev => prev.map(f => 
        f.file === file ? { ...f, status: "processing" } : f
      ));

      // Parse the file
      const transactions = await parseAdvancedCSV(file);
      
      if (transactions.length === 0) {
        throw new Error("No valid transactions found in file");
      }

      console.log("Parsed transactions:", transactions);

      // Upload to server
      await uploadMutation.mutateAsync(transactions);

      // Mark as completed
      setUploadedFiles(prev => prev.map(f => 
        f.file === file ? { ...f, status: "completed" } : f
      ));

    } catch (error) {
      setUploadedFiles(prev => prev.map(f => 
        f.file === file ? { 
          ...f, 
          status: "error", 
          error: error instanceof Error ? error.message : "Failed to process file"
        } : f
      ));
    }
  }, [uploadMutation]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    acceptedFiles.forEach(processFile);
  }, [processFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: true
  });

  const removeFile = (fileToRemove: File) => {
    setUploadedFiles(prev => prev.filter(f => f.file !== fileToRemove));
  };

  return (
    <div className="space-y-4">
      <div 
        {...getRootProps()} 
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer",
          isDragActive 
            ? "border-financial-primary bg-slate-50" 
            : "border-slate-300 hover:border-financial-primary hover:bg-slate-50"
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center space-y-4">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
            <CloudUpload className="w-8 h-8 text-slate-400" />
          </div>
          <div>
            <p className="text-lg font-medium text-slate-900">
              {isDragActive ? "Drop your files here" : "Drop your CSV or Excel files here"}
            </p>
            <p className="text-slate-600">or click to browse</p>
          </div>
          <div className="flex items-center space-x-4 text-sm text-slate-500">
            <span><FileText className="w-4 h-4 inline mr-1" />CSV</span>
            <span><FileText className="w-4 h-4 inline mr-1" />Excel</span>
            <span>Max 10MB</span>
          </div>
        </div>
      </div>

      {/* Upload Progress */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-3">
          {uploadedFiles.map((uploadedFile, index) => (
            <div key={index} className="bg-slate-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-slate-400" />
                  <span className="text-sm font-medium text-slate-900">
                    {uploadedFile.file.name}
                  </span>
                  {uploadedFile.status === "completed" && (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile(uploadedFile.file)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              {uploadedFile.status !== "completed" && (
                <div className="mb-2">
                  <div className="flex items-center justify-between text-sm text-slate-600 mb-1">
                    <span>
                      {uploadedFile.status === "uploading" && "Uploading..."}
                      {uploadedFile.status === "processing" && "Processing..."}
                      {uploadedFile.status === "error" && "Error"}
                    </span>
                    {uploadedFile.status === "uploading" && (
                      <span>{uploadedFile.progress}%</span>
                    )}
                  </div>
                  <Progress 
                    value={uploadedFile.status === "uploading" ? uploadedFile.progress : 100} 
                    className="h-2"
                  />
                </div>
              )}

              {uploadedFile.status === "error" && uploadedFile.error && (
                <p className="text-sm text-red-600 mt-2">{uploadedFile.error}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
