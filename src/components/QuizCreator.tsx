'use client';

import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { doc, setDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, Trash2 } from 'lucide-react';

type Question = {
  question: string;
  options: string[];
  correctAnswer: string;
  topic: string;
};

type QuizData = {
  title: string;
  description: string;
  questions: Question[];
};

interface QuizCreatorProps {
  onQuizCreated?: (quizId: string) => void;
}

export default function QuizCreator({ onQuizCreated }: QuizCreatorProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [quiz, setQuiz] = useState<QuizData>({
    title: '',
    description: '',
    questions: [
      {
        question: '',
        options: ['', '', '', ''],
        correctAnswer: '',
        topic: ''
      }
    ]
  });
  const [isCreating, setIsCreating] = useState(false);

  const addQuestion = () => {
    setQuiz(prev => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          question: '',
          options: ['', '', '', ''],
          correctAnswer: '',
          topic: ''
        }
      ]
    }));
  };

  const removeQuestion = (index: number) => {
    if (quiz.questions.length > 1) {
      setQuiz(prev => ({
        ...prev,
        questions: prev.questions.filter((_, i) => i !== index)
      }));
    }
  };

  const updateQuestion = (index: number, field: keyof Question, value: string | string[]) => {
    setQuiz(prev => ({
      ...prev,
      questions: prev.questions.map((q, i) => 
        i === index ? { ...q, [field]: value } : q
      )
    }));
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    setQuiz(prev => ({
      ...prev,
      questions: prev.questions.map((q, i) => 
        i === questionIndex 
          ? { ...q, options: q.options.map((opt, oi) => oi === optionIndex ? value : opt) }
          : q
      )
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.uid) {
      toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to create a quiz.' });
      return;
    }

    // Validate quiz data
    if (!quiz.title.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Please enter a quiz title.' });
      return;
    }

    const invalidQuestions = quiz.questions.some(q => 
      !q.question.trim() || 
      q.options.some(opt => !opt.trim()) || 
      !q.correctAnswer.trim() ||
      !q.options.includes(q.correctAnswer)
    );

    if (invalidQuestions) {
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Please complete all questions and ensure correct answers match one of the options.' 
      });
      return;
    }

    setIsCreating(true);

    try {
      const quizRef = doc(collection(db, 'quizzes'));
      const quizData = {
        title: quiz.title,
        description: quiz.description,
        questions: quiz.questions,
        teacherId: user.uid,
        createdAt: serverTimestamp(),
        isActive: true
      };

      await setDoc(quizRef, quizData);

      toast({ 
        title: 'Success', 
        description: 'Quiz created successfully!' 
      });

      // Reset form
      setQuiz({
        title: '',
        description: '',
        questions: [
          {
            question: '',
            options: ['', '', '', ''],
            correctAnswer: '',
            topic: ''
          }
        ]
      });

      onQuizCreated?.(quizRef.id);

    } catch (error) {
      console.error('Error creating quiz:', error);
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Failed to create quiz. Please try again.' 
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create New Quiz</CardTitle>
        <CardDescription>Design a quiz for your students with multiple choice questions.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Quiz Info */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Quiz Title</Label>
              <Input
                id="title"
                value={quiz.title}
                onChange={(e) => setQuiz(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter quiz title..."
                required
              />
            </div>
            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                value={quiz.description}
                onChange={(e) => setQuiz(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter quiz description..."
                rows={2}
              />
            </div>
          </div>

          {/* Questions */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Questions</h3>
              <Button type="button" onClick={addQuestion} variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Question
              </Button>
            </div>

            {quiz.questions.map((question, qIndex) => (
              <Card key={qIndex} className="p-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Question {qIndex + 1}</h4>
                    {quiz.questions.length > 1 && (
                      <Button
                        type="button"
                        onClick={() => removeQuestion(qIndex)}
                        variant="outline"
                        size="sm"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div>
                    <Label>Question Text</Label>
                    <Textarea
                      value={question.question}
                      onChange={(e) => updateQuestion(qIndex, 'question', e.target.value)}
                      placeholder="Enter your question..."
                      rows={2}
                      required
                    />
                  </div>

                  <div>
                    <Label>Topic (Optional)</Label>
                    <Input
                      value={question.topic}
                      onChange={(e) => updateQuestion(qIndex, 'topic', e.target.value)}
                      placeholder="e.g., History, Math, Science..."
                    />
                  </div>

                  <div>
                    <Label>Answer Options</Label>
                    <div className="space-y-2">
                      {question.options.map((option, oIndex) => (
                        <div key={oIndex} className="flex items-center space-x-2">
                          <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                            {String.fromCharCode(65 + oIndex)}
                          </span>
                          <Input
                            value={option}
                            onChange={(e) => updateOption(qIndex, oIndex, e.target.value)}
                            placeholder={`Option ${String.fromCharCode(65 + oIndex)}`}
                            required
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label>Correct Answer</Label>
                    <RadioGroup
                      value={question.correctAnswer}
                      onValueChange={(value) => updateQuestion(qIndex, 'correctAnswer', value)}
                    >
                      {question.options.map((option, oIndex) => (
                        <div key={oIndex} className="flex items-center space-x-2">
                          <RadioGroupItem value={option} id={`q${qIndex}-opt${oIndex}`} />
                          <Label htmlFor={`q${qIndex}-opt${oIndex}`} className="text-sm">
                            {String.fromCharCode(65 + oIndex)}) {option || `Option ${String.fromCharCode(65 + oIndex)}`}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Button type="submit" disabled={isCreating} className="w-full">
            {isCreating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating Quiz...
              </>
            ) : (
              'Create Quiz'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
