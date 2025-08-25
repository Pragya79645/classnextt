'use client';

import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Loader2, Clock, CheckCircle, ArrowLeft, ArrowRight } from 'lucide-react';

type QuizQuestion = {
  id: number;
  question: string;
  options: string[];
  topic: string;
};

type Quiz = {
  id: string;
  title: string;
  description: string;
  questions: QuizQuestion[];
  totalQuestions: number;
  createdAt: string;
};

interface QuizAttemptProps {
  quizId: string;
  onComplete: (result: any) => void;
  onBack: () => void;
}

export default function QuizAttempt({ quizId, onComplete, onBack }: QuizAttemptProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeStarted] = useState(Date.now());

  // Fetch quiz data
  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const response = await fetch(`/api/quizzes/${quizId}`);
        if (response.ok) {
          const data = await response.json();
          setQuiz(data);
        } else {
          toast({ 
            variant: 'destructive', 
            title: 'Error', 
            description: 'Failed to load quiz' 
          });
        }
      } catch (error) {
        toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: 'Failed to load quiz' 
        });
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [quizId, toast]);

  const handleAnswerChange = (questionId: number, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const nextQuestion = () => {
    if (currentQuestion < (quiz?.questions.length || 0) - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const prevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    }
  };

  const submitQuiz = async () => {
    if (!user?.uid || !quiz) return;

    // Check if all questions are answered
    const unansweredQuestions = quiz.questions.filter(q => !answers[q.id]);
    if (unansweredQuestions.length > 0) {
      toast({
        variant: 'destructive',
        title: 'Incomplete Quiz',
        description: `Please answer all questions before submitting. ${unansweredQuestions.length} question(s) remaining.`
      });
      return;
    }

    setSubmitting(true);

    try {
      const timeTaken = Math.round((Date.now() - timeStarted) / 1000); // in seconds
      
      // Convert answers to array format expected by API
      const answersArray = quiz.questions.map(q => answers[q.id]);

      const response = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          quizId: quiz.id,
          studentId: user.uid,
          answers: answersArray,
          timeTaken
        }),
      });

      if (response.ok) {
        const result = await response.json();
        toast({
          title: 'Quiz Submitted!',
          description: `You scored ${result.score}/${result.total} (${result.accuracy}%)`
        });
        onComplete(result);
      } else {
        const error = await response.json();
        toast({
          variant: 'destructive',
          title: 'Submission Failed',
          description: error.message || 'Failed to submit quiz'
        });
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to submit quiz. Please try again.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (!quiz) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">Quiz Not Found</h3>
            <p className="text-muted-foreground mb-4">The quiz you're looking for doesn't exist.</p>
            <Button onClick={onBack}>Go Back</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const progress = ((currentQuestion + 1) / quiz.questions.length) * 100;
  const currentQ = quiz.questions[currentQuestion];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="space-y-6">
      {/* Quiz Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{quiz.title}</CardTitle>
              <CardDescription>{quiz.description}</CardDescription>
            </div>
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Quizzes
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Question {currentQuestion + 1} of {quiz.questions.length}</span>
              <span>{answeredCount}/{quiz.questions.length} answered</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        </CardContent>
      </Card>

      {/* Question Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Question {currentQuestion + 1}
            {currentQ.topic && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({currentQ.topic})
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-lg font-medium">{currentQ.question}</div>
          
          <RadioGroup
            value={answers[currentQ.id] || ''}
            onValueChange={(value) => handleAnswerChange(currentQ.id, value)}
          >
            {currentQ.options.map((option, index) => (
              <div key={index} className="flex items-center space-x-2">
                <RadioGroupItem value={option} id={`option-${index}`} />
                <Label htmlFor={`option-${index}`} className="text-base cursor-pointer">
                  {String.fromCharCode(65 + index)}) {option}
                </Label>
              </div>
            ))}
          </RadioGroup>

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4">
            <Button
              variant="outline"
              onClick={prevQuestion}
              disabled={currentQuestion === 0}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>

            {currentQuestion === quiz.questions.length - 1 ? (
              <Button
                onClick={submitQuiz}
                disabled={submitting || answeredCount < quiz.questions.length}
                className="bg-green-600 hover:bg-green-700"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Submit Quiz
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={nextQuestion}
                disabled={currentQuestion === quiz.questions.length - 1}
              >
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Answer Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Answer Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-10 gap-2">
            {quiz.questions.map((q, index) => (
              <Button
                key={q.id}
                variant={currentQuestion === index ? "default" : "outline"}
                size="sm"
                className={`h-10 w-10 ${
                  answers[q.id] 
                    ? currentQuestion === index 
                      ? "bg-blue-600 text-white" 
                      : "bg-green-100 text-green-800 border-green-300"
                    : currentQuestion === index
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-600"
                }`}
                onClick={() => setCurrentQuestion(index)}
              >
                {index + 1}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
