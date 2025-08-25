'use client';

import { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { summarizeNotes } from '@/ai/flows/summarize-notes';
import { generateQuizzes } from '@/ai/flows/generate-quizzes';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, UploadCloud, FileText, BrainCircuit, ClipboardList, BarChart2 } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.mjs`;

type Quiz = {
  mcqQuestions: string[];
  shortAnswerQuestions: string[];
};

export default function TeacherDashboard() {
  const { toast } = useToast();
  const [extractedText, setExtractedText] = useState('');
  const [fileName, setFileName] = useState('');
  const [summary, setSummary] = useState('');
  const [quizzes, setQuizzes] = useState<Quiz | null>(null);
  const [isLoading, setIsLoading] = useState({
    pdf: false,
    summary: false,
    quiz: false,
  });

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || file.type !== 'application/pdf') {
      toast({ variant: 'destructive', title: 'Invalid File', description: 'Please upload a valid PDF file.' });
      return;
    }

    setFileName(file.name);
    setIsLoading(prev => ({ ...prev, pdf: true }));

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const typedArray = new Uint8Array(e.target?.result as ArrayBuffer);
        const pdf = await pdfjsLib.getDocument(typedArray).promise;
        let text = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          text += content.items.map(item => ('str' in item ? item.str : '')).join(' ');
        }
        setExtractedText(text);
        toast({ title: 'Success', description: 'PDF content extracted successfully.' });
      };
      reader.readAsArrayBuffer(file);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to extract text from PDF.' });
    } finally {
      setIsLoading(prev => ({ ...prev, pdf: false }));
    }
  };

  const handleSummarize = async () => {
    if (!extractedText) {
      toast({ variant: 'destructive', title: 'No Content', description: 'Please upload and extract a PDF first.' });
      return;
    }
    setIsLoading(prev => ({ ...prev, summary: true }));
    try {
      const result = await summarizeNotes({ text: extractedText });
      setSummary(result.summary);
      toast({ title: 'Success', description: 'Notes summarized successfully.' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to generate summary.' });
    } finally {
      setIsLoading(prev => ({ ...prev, summary: false }));
    }
  };

  const handleGenerateQuiz = async () => {
    if (!extractedText) {
      toast({ variant: 'destructive', title: 'No Content', description: 'Please upload and extract a PDF first.' });
      return;
    }
    // Limit content length to avoid backend errors (e.g., 8000 chars)
    const trimmedContent = extractedText.length > 8000 ? extractedText.slice(0, 8000) : extractedText;
    setIsLoading(prev => ({ ...prev, quiz: true }));
    try {
      const result = await generateQuizzes({ content: trimmedContent, numQuestions: 5 });
      setQuizzes(result);
      toast({ title: 'Success', description: 'Quiz generated successfully.' });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error?.message || 'Failed to generate quiz. Please try with a shorter PDF or check your connection.'
      });
    } finally {
      setIsLoading(prev => ({ ...prev, quiz: false }));
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  return (
    <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
      <motion.div variants={itemVariants}>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Teacher Dashboard</h1>
        <p className="text-muted-foreground">Create learning materials and track student progress.</p>
      </motion.div>
      
      <Tabs defaultValue="generator" className="mt-6">
        <TabsList>
          <TabsTrigger value="generator"><BrainCircuit className="mr-2 h-4 w-4" />Content Generator</TabsTrigger>
          <TabsTrigger value="performance"><BarChart2 className="mr-2 h-4 w-4" />Student Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="generator" className="mt-4">
          <motion.div variants={itemVariants}>
            <Card>
              <CardHeader>
                <CardTitle>Upload Learning Material</CardTitle>
                <CardDescription>Upload a PDF to automatically generate notes and quizzes.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-8 text-center">
                  <UploadCloud className="mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="mb-2 font-semibold">Click to upload or drag and drop</p>
                  <p className="text-sm text-muted-foreground">PDF files up to 10MB</p>
                  <Input id="pdf-upload" type="file" className="hidden" onChange={handleFileChange} accept=".pdf" />
                  <Button asChild variant="outline" className="mt-4">
                    <label htmlFor="pdf-upload">
                      {isLoading.pdf ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Browse File
                    </label>
                  </Button>
                  {fileName && <p className="mt-4 text-sm font-medium">{fileName}</p>}
                </div>

                {extractedText && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <h3 className="text-lg font-semibold flex items-center"><FileText className="mr-2 h-5 w-5" />Extracted Content</h3>
                    <div className="relative w-full p-2 bg-background rounded-md border">
                      <div style={{ overflowX: 'auto', overflowY: 'visible', width: '100%' }}>
                        <Textarea
                          value={extractedText}
                          readOnly
                          rows={20}
                          className="font-code text-xs bg-muted/50 resize-y max-h-[400px] min-h-[120px] w-full"
                          style={{ whiteSpace: 'pre', wordBreak: 'break-word', minWidth: '600px' }}
                        />
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="absolute top-2 right-2 z-10"
                        onClick={() => navigator.clipboard.writeText(extractedText)}
                      >Copy</Button>
                    </div>
                    <div className="flex flex-wrap gap-4">
                      <Button onClick={handleSummarize} disabled={isLoading.summary}>
                        {isLoading.summary ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <BrainCircuit className="mr-2 h-4 w-4" />}
                        Generate Summary
                      </Button>
                      <Button onClick={handleGenerateQuiz} disabled={isLoading.quiz} variant="secondary">
                        {isLoading.quiz ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ClipboardList className="mr-2 h-4 w-4" />}
                        Generate Quiz
                      </Button>
                    </div>
                  </motion.div>
                )}

                {summary && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 pt-4">
                    <Card>
                      <CardHeader><CardTitle>AI-Generated Summary</CardTitle></CardHeader>
                      <CardContent><p className="prose dark:prose-invert max-w-none">{summary}</p></CardContent>
                    </Card>
                  </motion.div>
                )}
                
                {quizzes && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 pt-4">
                     <Card>
                      <CardHeader><CardTitle>AI-Generated Quiz</CardTitle></CardHeader>
                      <CardContent>
                        <Accordion type="single" collapsible className="w-full">
                          <AccordionItem value="mcq">
                            <AccordionTrigger>Multiple Choice Questions</AccordionTrigger>
                            <AccordionContent>
                              <ul className="list-decimal list-inside space-y-4">
                                {quizzes.mcqQuestions.map((q, i) => <li key={i} className="prose dark:prose-invert max-w-none whitespace-pre-wrap font-code text-sm">{q}</li>)}
                              </ul>
                            </AccordionContent>
                          </AccordionItem>
                          <AccordionItem value="short-answer">
                            <AccordionTrigger>Short Answer Questions</AccordionTrigger>
                            <AccordionContent>
                               <ul className="list-decimal list-inside space-y-2">
                                {quizzes.shortAnswerQuestions.map((q, i) => <li key={i}>{q}</li>)}
                              </ul>
                            </AccordionContent>
                          </AccordionItem>
                        </Accordion>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>
        <TabsContent value="performance">
            <motion.div variants={itemVariants}>
                <Card>
                    <CardHeader>
                        <CardTitle>Student Performance</CardTitle>
                        <CardDescription>This feature is coming soon. Here's a preview of what to expect.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center justify-center text-center text-muted-foreground p-16">
                      <div>
                        <BarChart2 className="h-16 w-16 mx-auto mb-4" />
                        <p>Detailed charts and analytics on student quiz scores and engagement will be displayed here.</p>
                      </div>
                    </CardContent>
                </Card>
            </motion.div>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
