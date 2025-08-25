'use client';

import { useState, useEffect } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { summarizeNotes } from '@/ai/flows/summarize-notes';
import { generateQuizzes } from '@/ai/flows/generate-quizzes';
import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, UploadCloud, FileText, BrainCircuit, ClipboardList, BarChart2, Users, TrendingDown, AlertTriangle, Plus, Sparkles, Award, Target, Brain, Activity, GraduationCap, Zap } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import QuizCreator from '@/components/QuizCreator';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.mjs`;

type Quiz = {
  mcqQuestions: string[];
  shortAnswerQuestions: string[];
};

type ClassAnalytics = {
  quizStats: Array<{
    quizId: string;
    title: string;
    totalAttempts: number;
    avgScore: number;
    createdAt: any;
  }>;
  lowestPerforming: Array<{
    studentId: string;
    name: string;
    avgScore: number;
    totalQuizzes: number;
  }>;
  topicHeatmap: Array<{
    topic: string;
    difficultyScore: number;
    totalAttempts: number;
  }>;
  totalStudents: number;
  totalQuizzes: number;
  totalAttempts: number;
};

export default function TeacherDashboard() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [extractedText, setExtractedText] = useState('');
  const [fileName, setFileName] = useState('');
  const [summary, setSummary] = useState('');
  const [quizzes, setQuizzes] = useState<Quiz | null>(null);
  const [classAnalytics, setClassAnalytics] = useState<ClassAnalytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [isLoading, setIsLoading] = useState({
    pdf: false,
    summary: false,
    quiz: false,
  });

  // Fetch class analytics
  useEffect(() => {
    const fetchClassAnalytics = async () => {
      if (!user?.uid) return;
      
      try {
        const response = await fetch(`/api/analytics/class?teacherId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          setClassAnalytics(data);
        }
      } catch (error) {
        console.error('Error fetching class analytics:', error);
      } finally {
        setLoadingAnalytics(false);
      }
    };

    fetchClassAnalytics();
  }, [user]);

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
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-6">
      <motion.div 
        initial="hidden" 
        animate="visible" 
        variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
        className="max-w-7xl mx-auto space-y-8"
      >
        {/* Enhanced Header */}
        <motion.div variants={itemVariants} className="relative overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-3xl p-8 text-white shadow-2xl">
            <div className="flex items-center justify-between relative z-10">
              <div className="space-y-2">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                  Teacher Dashboard 🎯
                </h1>
                <p className="text-blue-100 text-lg">
                  Create engaging content and track student success
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-6 py-4 text-center">
                  <div className="text-2xl font-bold">{classAnalytics?.totalStudents || 0}</div>
                  <div className="text-xs text-blue-100">Active Students</div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-xl px-6 py-4 text-center">
                  <div className="text-2xl font-bold">{classAnalytics?.totalQuizzes || 0}</div>
                  <div className="text-xs text-blue-100">Quizzes Created</div>
                </div>
              </div>
            </div>
            
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-white/10 to-transparent rounded-full -translate-y-32 translate-x-32"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-white/5 to-transparent rounded-full translate-y-24 -translate-x-24"></div>
          </div>
        </motion.div>
        
        {/* Enhanced Tabs */}
        <motion.div variants={itemVariants}>
          <Tabs defaultValue="generator" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 bg-white/70 backdrop-blur-sm p-2 rounded-2xl shadow-lg border-0">
              <TabsTrigger 
                value="generator" 
                className="rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-500 data-[state=active]:to-purple-500 data-[state=active]:text-white data-[state=active]:shadow-lg py-3"
              >
                <BrainCircuit className="mr-2 h-5 w-5" />
                Content Generator
              </TabsTrigger>
              <TabsTrigger 
                value="quiz-creator" 
                className="rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white data-[state=active]:shadow-lg py-3"
              >
                <Plus className="mr-2 h-5 w-5" />
                Create Quiz
              </TabsTrigger>
              <TabsTrigger 
                value="performance" 
                className="rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-500 data-[state=active]:to-orange-500 data-[state=active]:text-white data-[state=active]:shadow-lg py-3"
              >
                <BarChart2 className="mr-2 h-5 w-5" />
                Analytics
              </TabsTrigger>
            </TabsList>

            <TabsContent value="generator" className="space-y-6">
              <motion.div variants={itemVariants}>
                <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl rounded-2xl overflow-hidden">
                  <CardHeader className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
                    <CardTitle className="flex items-center text-2xl">
                      <Sparkles className="mr-3 h-7 w-7" />
                      AI Content Generator
                    </CardTitle>
                    <CardDescription className="text-indigo-100">
                      Upload PDFs to automatically generate summaries and quizzes using AI
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-8 space-y-8">
                    {/* Enhanced Upload Area */}
                    <div className="relative overflow-hidden">
                      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-gradient-to-br from-indigo-50 to-purple-50 p-12 text-center transition-all duration-300 hover:border-indigo-400 hover:bg-gradient-to-br hover:from-indigo-100 hover:to-purple-100">
                        <div className="bg-gradient-to-br from-indigo-100 to-purple-100 p-4 rounded-full mb-6">
                          <UploadCloud className="h-12 w-12 text-indigo-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2 text-gray-800">Upload Learning Material</h3>
                        <p className="text-gray-600 mb-6">Drag and drop your PDF files or click to browse</p>
                        <Input id="pdf-upload" type="file" className="hidden" onChange={handleFileChange} accept=".pdf" />
                        <Button asChild variant="outline" className="bg-white hover:bg-indigo-50 border-indigo-200 px-8 py-3 rounded-xl shadow-lg">
                          <label htmlFor="pdf-upload" className="cursor-pointer">
                            {isLoading.pdf ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <FileText className="mr-2 h-5 w-5" />}
                            {isLoading.pdf ? 'Processing...' : 'Choose PDF File'}
                          </label>
                        </Button>
                        {fileName && (
                          <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-6 p-3 bg-white rounded-lg shadow-sm border border-indigo-100"
                          >
                            <p className="text-sm font-medium text-indigo-700">📄 {fileName}</p>
                          </motion.div>
                        )}
                      </div>
                    </div>

                    {extractedText && (
                      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div className="flex items-center space-x-3">
                          <div className="bg-green-100 p-2 rounded-lg">
                            <FileText className="h-6 w-6 text-green-600" />
                          </div>
                          <h3 className="text-xl font-semibold text-gray-800">Extracted Content</h3>
                          <Badge className="bg-green-100 text-green-700 border-green-200">Ready for AI Processing</Badge>
                        </div>
                        
                        <Card className="border-2 border-green-200 bg-green-50/50">
                          <CardContent className="p-6">
                            <div className="relative">
                              <Textarea
                                value={extractedText}
                                readOnly
                                rows={12}
                                className="bg-white border-green-200 focus:border-green-400 resize-none text-sm"
                                style={{ whiteSpace: 'pre-wrap' }}
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                className="absolute top-2 right-2 bg-white hover:bg-green-50 border-green-200"
                                onClick={() => {
                                  navigator.clipboard.writeText(extractedText);
                                  toast({ title: "Copied!", description: "Text copied to clipboard" });
                                }}
                              >
                                Copy
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                        
                        <div className="flex flex-wrap gap-4">
                          <Button 
                            onClick={handleSummarize} 
                            disabled={isLoading.summary}
                            className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white px-6 py-3 rounded-xl shadow-lg"
                          >
                            {isLoading.summary ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Brain className="mr-2 h-5 w-5" />}
                            Generate Summary
                          </Button>
                          <Button 
                            onClick={handleGenerateQuiz} 
                            disabled={isLoading.quiz} 
                            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-6 py-3 rounded-xl shadow-lg"
                          >
                            {isLoading.quiz ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <ClipboardList className="mr-2 h-5 w-5" />}
                            Generate Quiz
                          </Button>
                        </div>
                      </motion.div>
                    )}

                    {summary && (
                      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div className="flex items-center space-x-3">
                          <div className="bg-blue-100 p-2 rounded-lg">
                            <Brain className="h-6 w-6 text-blue-600" />
                          </div>
                          <h3 className="text-xl font-semibold text-gray-800">AI-Generated Summary</h3>
                          <Badge className="bg-blue-100 text-blue-700 border-blue-200">Ready</Badge>
                        </div>
                        <Card className="border-2 border-blue-200 bg-blue-50/50">
                          <CardContent className="p-6">
                            <div className="prose prose-blue max-w-none">
                              <p className="text-gray-700 leading-relaxed">{summary}</p>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    )}
                    
                    {quizzes && (
                      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                        <div className="flex items-center space-x-3">
                          <div className="bg-purple-100 p-2 rounded-lg">
                            <ClipboardList className="h-6 w-6 text-purple-600" />
                          </div>
                          <h3 className="text-xl font-semibold text-gray-800">AI-Generated Quiz</h3>
                          <Badge className="bg-purple-100 text-purple-700 border-purple-200">Ready</Badge>
                        </div>
                        <Card className="border-2 border-purple-200 bg-purple-50/50">
                          <CardContent className="p-6">
                            <Accordion type="single" collapsible className="space-y-4">
                              <AccordionItem value="mcq" className="border border-purple-200 rounded-lg bg-white">
                                <AccordionTrigger className="px-4 py-3 hover:no-underline">
                                  <div className="flex items-center space-x-2">
                                    <Target className="h-5 w-5 text-purple-600" />
                                    <span className="font-semibold">Multiple Choice Questions</span>
                                  </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-4 pb-4">
                                  <div className="space-y-4">
                                    {quizzes.mcqQuestions && quizzes.mcqQuestions.map((q, i) => (
                                      <div key={i} className="p-4 bg-gray-50 rounded-lg border">
                                        <p className="font-medium text-gray-800">{i + 1}. {q}</p>
                                      </div>
                                    ))}
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                              <AccordionItem value="short-answer" className="border border-purple-200 rounded-lg bg-white">
                                <AccordionTrigger className="px-4 py-3 hover:no-underline">
                                  <div className="flex items-center space-x-2">
                                    <FileText className="h-5 w-5 text-purple-600" />
                                    <span className="font-semibold">Short Answer Questions</span>
                                  </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-4 pb-4">
                                  <div className="space-y-4">
                                    {quizzes.shortAnswerQuestions && quizzes.shortAnswerQuestions.map((q, i) => (
                                      <div key={i} className="p-4 bg-gray-50 rounded-lg border">
                                        <p className="font-medium text-gray-800">{i + 1}. {q}</p>
                                      </div>
                                    ))}
                                  </div>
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
        
                    <TabsContent value="quiz-creator" className="space-y-6">
              <motion.div variants={itemVariants}>
                <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl rounded-2xl overflow-hidden">
                  <CardHeader className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                    <CardTitle className="flex items-center text-2xl">
                      <Plus className="mr-3 h-7 w-7" />
                      Interactive Quiz Creator
                    </CardTitle>
                    <CardDescription className="text-purple-100">
                      Create engaging quizzes for your students with AI assistance
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-8">
                    <QuizCreator onQuizCreated={(quizId) => {
                      toast({ 
                        title: 'Success! 🎉', 
                        description: 'Quiz created successfully and ready for students!' 
                      });
                      // Refresh analytics when a new quiz is created
                      if (user?.uid) {
                        fetch(`/api/analytics/class?teacherId=${user.uid}`)
                          .then(res => res.json())
                          .then(data => setClassAnalytics(data))
                          .catch(console.error);
                      }
                    }} />
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            <TabsContent value="performance" className="space-y-6">
              <motion.div variants={itemVariants}>
                <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl rounded-2xl overflow-hidden">
                  <CardHeader className="bg-gradient-to-r from-pink-500 to-orange-500 text-white">
                    <CardTitle className="flex items-center text-2xl">
                      <BarChart2 className="mr-3 h-7 w-7" />
                      Student Performance Analytics
                    </CardTitle>
                    <CardDescription className="text-pink-100">
                      Track student progress and identify areas for improvement
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-8">
                    {loadingAnalytics ? (
                      <div className="flex items-center justify-center py-20">
                        <div className="text-center space-y-4">
                          <Loader2 className="h-12 w-12 animate-spin mx-auto text-indigo-600" />
                          <p className="text-gray-600">Loading analytics...</p>
                        </div>
                      </div>
                    ) : !classAnalytics ? (
                      <div className="text-center py-20">
                        <div className="bg-gradient-to-br from-gray-100 to-gray-200 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                          <BarChart2 className="h-12 w-12 text-gray-500" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">No Analytics Data</h3>
                        <p className="text-gray-600">Create quizzes and wait for student attempts to see analytics</p>
                      </div>
                    ) : (
                      <div className="space-y-8">
                        {/* Enhanced Stats Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0 shadow-lg">
                            <CardContent className="p-6">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="text-blue-100 text-sm font-medium">Total Students</p>
                                  <p className="text-3xl font-bold mt-1">{classAnalytics.totalStudents}</p>
                                </div>
                                <Users className="h-8 w-8 text-blue-200" />
                              </div>
                            </CardContent>
                          </Card>
                          
                          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-0 shadow-lg">
                            <CardContent className="p-6">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="text-green-100 text-sm font-medium">Total Quizzes</p>
                                  <p className="text-3xl font-bold mt-1">{classAnalytics.totalQuizzes}</p>
                                </div>
                                <ClipboardList className="h-8 w-8 text-green-200" />
                              </div>
                            </CardContent>
                          </Card>
                          
                          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0 shadow-lg">
                            <CardContent className="p-6">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="text-purple-100 text-sm font-medium">Total Attempts</p>
                                  <p className="text-3xl font-bold mt-1">{classAnalytics.totalAttempts}</p>
                                </div>
                                <Activity className="h-8 w-8 text-purple-200" />
                              </div>
                            </CardContent>
                          </Card>
                        </div>

                        {/* Charts and Analytics */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          {/* Quiz Performance Chart */}
                          {classAnalytics.quizStats && classAnalytics.quizStats.length > 0 && (
                            <Card className="border-0 shadow-lg">
                              <CardHeader>
                                <CardTitle className="flex items-center">
                                  <Award className="mr-2 h-6 w-6 text-blue-600" />
                                  Quiz Performance Overview
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <Bar
                                  data={{
                                    labels: classAnalytics.quizStats.map(q => q.title.slice(0, 20) + '...'),
                                    datasets: [{
                                      label: 'Average Score (%)',
                                      data: classAnalytics.quizStats.map(q => q.avgScore),
                                      backgroundColor: 'rgba(59, 130, 246, 0.6)',
                                      borderColor: 'rgb(59, 130, 246)',
                                      borderWidth: 2,
                                      borderRadius: 8,
                                      borderSkipped: false,
                                    }]
                                  }}
                                  options={{
                                    responsive: true,
                                    plugins: {
                                      legend: { display: false },
                                      title: { display: false }
                                    },
                                    scales: {
                                      y: { 
                                        beginAtZero: true, 
                                        max: 100,
                                        grid: { color: 'rgba(0,0,0,0.1)' }
                                      },
                                      x: { grid: { display: false } }
                                    }
                                  }}
                                />
                              </CardContent>
                            </Card>
                          )}

                          {/* Topic Difficulty Heatmap */}
                          {classAnalytics.topicHeatmap && classAnalytics.topicHeatmap.length > 0 && (
                            <Card className="border-0 shadow-lg">
                              <CardHeader>
                                <CardTitle className="flex items-center">
                                  <AlertTriangle className="mr-2 h-6 w-6 text-orange-600" />
                                  Topic Difficulty Analysis
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-4">
                                  {classAnalytics.topicHeatmap.map((topic, index) => (
                                    <div key={index} className="space-y-2">
                                      <div className="flex justify-between items-center">
                                        <span className="font-medium text-gray-800">{topic.topic}</span>
                                        <Badge 
                                          variant={topic.difficultyScore > 70 ? "destructive" : topic.difficultyScore > 40 ? "secondary" : "default"}
                                          className="text-xs"
                                        >
                                          {topic.difficultyScore > 70 ? "High" : topic.difficultyScore > 40 ? "Medium" : "Low"} Difficulty
                                        </Badge>
                                      </div>
                                      <div className="relative">
                                        <div className="w-full bg-gray-200 rounded-full h-3">
                                          <div 
                                            className={`h-3 rounded-full transition-all duration-500 ${
                                              topic.difficultyScore > 70 ? 'bg-red-500' : 
                                              topic.difficultyScore > 40 ? 'bg-yellow-500' : 'bg-green-500'
                                            }`}
                                            style={{ width: `${Math.min(topic.difficultyScore, 100)}%` }}
                                          />
                                        </div>
                                        <span className="text-xs text-gray-500 mt-1">
                                          {topic.totalAttempts} attempts
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}
                        </div>

                        {/* Struggling Students */}
                        {classAnalytics.lowestPerforming && classAnalytics.lowestPerforming.length > 0 && (
                          <Card className="border-0 shadow-lg bg-gradient-to-br from-red-50 to-orange-50">
                            <CardHeader>
                              <CardTitle className="flex items-center text-red-700">
                                <TrendingDown className="mr-2 h-6 w-6" />
                                Students Needing Support
                              </CardTitle>
                              <CardDescription className="text-red-600">
                                Students who may benefit from additional help
                              </CardDescription>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-4">
                                {classAnalytics.lowestPerforming.map((student, index) => (
                                  <motion.div 
                                    key={student.studentId}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm border border-red-200"
                                  >
                                    <div className="flex items-center space-x-3">
                                      <div className="bg-red-100 p-2 rounded-full">
                                        <Users className="h-5 w-5 text-red-600" />
                                      </div>
                                      <div>
                                        <p className="font-medium text-gray-800">{student.name}</p>
                                        <p className="text-sm text-gray-500">{student.totalQuizzes} quizzes attempted</p>
                                      </div>
                                    </div>
                                    <Badge variant="destructive" className="bg-red-100 text-red-700 border-red-200">
                                      {student.avgScore.toFixed(1)}% avg
                                    </Badge>
                                  </motion.div>
                                ))}
                              </div>
                            </CardContent>
                          </Card>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>
        
            <TabsContent value="performance">
          <motion.div variants={itemVariants}>
            {loadingAnalytics ? (
              <Card>
                <CardContent className="flex items-center justify-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </CardContent>
              </Card>
            ) : classAnalytics ? (
              <div className="space-y-6">
                {/* Overview Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium flex items-center">
                        <Users className="mr-2 h-4 w-4" />
                        Total Students
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{classAnalytics?.totalStudents || 0}</div>
                      <p className="text-xs text-muted-foreground">Active learners</p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium flex items-center">
                        <ClipboardList className="mr-2 h-4 w-4" />
                        Total Quizzes
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{classAnalytics?.totalQuizzes || 0}</div>
                      <p className="text-xs text-muted-foreground">Created</p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium flex items-center">
                        <BarChart2 className="mr-2 h-4 w-4" />
                        Total Attempts
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{classAnalytics?.totalAttempts || 0}</div>
                      <p className="text-xs text-muted-foreground">Quiz submissions</p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium flex items-center">
                        <TrendingDown className="mr-2 h-4 w-4" />
                        Avg Engagement
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {(classAnalytics?.totalStudents || 0) > 0 
                          ? Math.round(((classAnalytics?.totalAttempts || 0) / (classAnalytics?.totalStudents || 1)) * 10) / 10
                          : 0
                        }
                      </div>
                      <p className="text-xs text-muted-foreground">Attempts per student</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Quiz Performance Chart */}
                {classAnalytics?.quizStats && classAnalytics.quizStats.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Quiz Performance Overview</CardTitle>
                      <CardDescription>Average scores for each quiz</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Bar
                        data={{
                          labels: classAnalytics.quizStats.map(quiz => quiz.title || 'Untitled Quiz'),
                          datasets: [
                            {
                              label: 'Average Score (%)',
                              data: classAnalytics.quizStats.map(quiz => quiz.avgScore),
                              backgroundColor: 'rgba(59, 130, 246, 0.5)',
                              borderColor: 'rgba(59, 130, 246, 1)',
                              borderWidth: 1,
                            },
                          ],
                        }}
                        options={{
                          responsive: true,
                          plugins: {
                            legend: {
                              position: 'top' as const,
                            },
                          },
                          scales: {
                            y: {
                              beginAtZero: true,
                              max: 100,
                            },
                          },
                        }}
                      />
                    </CardContent>
                  </Card>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Lowest Performing Students */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <AlertTriangle className="mr-2 h-5 w-5 text-yellow-500" />
                        Students Needing Support
                      </CardTitle>
                      <CardDescription>Students with lower average scores</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {classAnalytics?.lowestPerforming && classAnalytics.lowestPerforming.length > 0 ? (
                        <div className="space-y-4">
                          {classAnalytics.lowestPerforming.slice(0, 5).map((student, index) => (
                            <div key={student.studentId} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                              <div>
                                <p className="font-medium">{student.name}</p>
                                <p className="text-sm text-muted-foreground">
                                  {student.totalQuizzes} quiz{student.totalQuizzes !== 1 ? 'es' : ''} completed
                                </p>
                              </div>
                              <div className={`px-3 py-1 rounded text-sm font-medium ${
                                student.avgScore < 50 ? 'bg-red-100 text-red-800' :
                                student.avgScore < 70 ? 'bg-yellow-100 text-yellow-800' :
                                'bg-green-100 text-green-800'
                              }`}>
                                {student.avgScore}%
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-center py-4">No performance data available yet.</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Topic Difficulty Heatmap */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Challenging Topics</CardTitle>
                      <CardDescription>Topics students struggle with most</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {classAnalytics?.topicHeatmap && classAnalytics.topicHeatmap.length > 0 ? (
                        <div className="space-y-4">
                          {classAnalytics.topicHeatmap.slice(0, 5).map((topic, index) => (
                            <div key={topic.topic} className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{topic.topic}</p>
                                <p className="text-sm text-muted-foreground">
                                  {topic.totalAttempts} struggle{topic.totalAttempts !== 1 ? 's' : ''}
                                </p>
                              </div>
                              <div className={`px-3 py-1 rounded text-sm font-medium ${
                                topic.difficultyScore > 70 ? 'bg-red-100 text-red-800' :
                                topic.difficultyScore > 50 ? 'bg-yellow-100 text-yellow-800' :
                                'bg-green-100 text-green-800'
                              }`}>
                                {topic.difficultyScore}% difficulty
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-muted-foreground text-center py-4">No topic difficulty data available yet.</p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Student Performance</CardTitle>
                  <CardDescription>No performance data available yet.</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center text-center text-muted-foreground p-16">
                  <div>
                    <BarChart2 className="h-16 w-16 mx-auto mb-4" />
                    <p>Create quizzes and track student progress to see detailed analytics here.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        </TabsContent>
          </Tabs>
        </motion.div>
      </motion.div>
    </div>
  );
}
