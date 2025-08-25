'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { aiDoubtSolver } from '@/ai/flows/ai-doubt-solver';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, BookOpen, ClipboardCheck, MessageSquare, Send, Sparkles } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';

const mockCourse = {
  id: 'hist101',
  title: 'Introduction to World History',
  notes: {
    title: 'Summary of The Renaissance',
    content: "The Renaissance, a fervent period of European cultural, artistic, political and economic 'rebirth' following the Middle Ages, is generally described as taking place from the 14th century to the 17th century. The Renaissance promoted the rediscovery of classical philosophy, literature and art. Some of the greatest thinkers, authors, statesmen, scientists and artists in human history thrived during this era, while global exploration opened up new lands and cultures to European commerce.",
  },
  quiz: {
    id: 'quiz1',
    title: 'Renaissance Quiz',
    mcq: [
      { question: "What does 'Renaissance' mean?", options: ['Rebirth', 'Revolution', 'Reformation', 'Resistance'], answer: 'Rebirth' },
      { question: 'When did the Renaissance take place?', options: ['10th-13th centuries', '14th-17th centuries', '18th-20th centuries', '5th-8th centuries'], answer: '14th-17th centuries' },
    ],
    shortAnswer: ['Who are two famous artists from the Renaissance?'],
  },
};

type Message = {
  role: 'user' | 'assistant';
  content: string;
};

export default function StudentDashboard() {
  const { toast } = useToast();
  const [doubt, setDoubt] = useState('');
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  const [isSolvingDoubt, setIsSolvingDoubt] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  const handleDoubtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doubt.trim()) return;

    const newHistory: Message[] = [...chatHistory, { role: 'user', content: doubt }];
    setChatHistory(newHistory);
    setDoubt('');
    setIsSolvingDoubt(true);

    try {
      const result = await aiDoubtSolver({
        question: doubt,
        context: mockCourse.notes.content,
      });
      setChatHistory([...newHistory, { role: 'assistant', content: result.answer }]);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not get an answer. Please try again.' });
    } finally {
      setIsSolvingDoubt(false);
    }
  };

  const handleQuizSubmit = () => {
    let correctAnswers = 0;
    mockCourse.quiz.mcq.forEach((q, index) => {
      if (selectedAnswers[index] === q.answer) {
        correctAnswers++;
      }
    });
    setScore(correctAnswers);
    setQuizSubmitted(true);
    toast({ title: 'Quiz Submitted!', description: `You scored ${correctAnswers} out of ${mockCourse.quiz.mcq.length}` });
  };
  
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  return (
    <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
      <motion.div variants={itemVariants}>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Student Dashboard</h1>
        <p className="text-muted-foreground">Welcome! Here are your learning materials for {mockCourse.title}.</p>
      </motion.div>
      
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Tabs defaultValue="notes">
            <TabsList>
              <TabsTrigger value="notes"><BookOpen className="mr-2 h-4 w-4" />Notes</TabsTrigger>
              <TabsTrigger value="quiz"><ClipboardCheck className="mr-2 h-4 w-4" />Quiz</TabsTrigger>
            </TabsList>
            <TabsContent value="notes" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>{mockCourse.notes.title}</CardTitle>
                  <CardDescription>AI-simplified notes from your teacher.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="prose dark:prose-invert max-w-none">{mockCourse.notes.content}</p>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="quiz" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>{mockCourse.quiz.title}</CardTitle>
                  <CardDescription>Test your knowledge. Select the correct answers and submit.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {mockCourse.quiz.mcq.map((q, index) => (
                    <div key={index}>
                      <p className="font-medium">{index + 1}. {q.question}</p>
                      <div className="mt-2 space-y-2">
                        {q.options.map(opt => (
                           <div key={opt} className={`flex items-center rounded-md border p-3 text-sm
                              ${quizSubmitted && q.answer === opt ? 'bg-green-100 dark:bg-green-900/50 border-green-500' : ''}
                              ${quizSubmitted && selectedAnswers[index] === opt && q.answer !== opt ? 'bg-red-100 dark:bg-red-900/50 border-red-500' : ''}`}>
                            <input
                              type="radio"
                              id={`q${index}_${opt}`}
                              name={`q${index}`}
                              value={opt}
                              checked={selectedAnswers[index] === opt}
                              onChange={(e) => setSelectedAnswers(prev => ({...prev, [index]: e.target.value}))}
                              className="mr-3"
                              disabled={quizSubmitted}
                            />
                            <label htmlFor={`q${index}_${opt}`}>{opt}</label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  <Button onClick={handleQuizSubmit} disabled={quizSubmitted}>
                    {quizSubmitted ? 'Submitted' : 'Submit Quiz'}
                  </Button>
                  {quizSubmitted && (
                    <p className="text-lg font-bold">Your Score: {score} / {mockCourse.quiz.mcq.length}</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="h-full flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center"><MessageSquare className="mr-2" />AI Doubt Solver</CardTitle>
              <CardDescription>Ask questions about the notes.</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
              <ScrollArea className="flex-1 pr-4 -mr-4 mb-4 h-64">
                <div className="space-y-4">
                {chatHistory.map((msg, index) => (
                  <div key={index} className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                    <div className={`flex flex-col gap-1 max-w-[320px] p-3 border rounded-xl ${msg.role === 'user' ? 'rounded-br-none bg-primary text-primary-foreground' : 'rounded-bl-none bg-muted'}`}>
                      <p className="text-sm font-normal">{msg.content}</p>
                    </div>
                  </div>
                ))}
                {isSolvingDoubt && (
                    <div className="flex items-start gap-2.5">
                       <div className="flex flex-col gap-1 max-w-[320px] p-3 border rounded-xl rounded-bl-none bg-muted">
                        <Sparkles className="h-5 w-5 text-accent animate-pulse" />
                       </div>
                    </div>
                )}
                </div>
              </ScrollArea>
              <form onSubmit={handleDoubtSubmit} className="flex gap-2 pt-4 border-t">
                <Textarea
                  placeholder="Type your question here..."
                  value={doubt}
                  onChange={(e) => setDoubt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleDoubtSubmit(e);
                    }
                  }}
                  rows={1}
                  className="resize-none"
                />
                <Button type="submit" size="icon" disabled={isSolvingDoubt}>
                  {isSolvingDoubt ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
