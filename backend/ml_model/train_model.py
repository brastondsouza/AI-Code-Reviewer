"""
Training script using predefined datasets
"""

import torch
from transformers import (
    AutoTokenizer, 
    AutoModelForSeq2SeqLM, 
    Trainer, 
    TrainingArguments,
    DataCollatorForSeq2Seq
)
from datasets import load_dataset, Dataset
import pandas as pd
import json
from tqdm import tqdm

class CodeReviewTrainer:
    def __init__(self, model_name="Salesforce/codet5-base"):
        """Initialize trainer with base model"""
        self.model_name = model_name
        self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        self.model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
        print(f"✅ Loaded base model: {model_name}")
    
    def load_huggingface_dataset(self):
        """Load dataset from Hugging Face"""
        print("📥 Loading dataset from Hugging Face...")
        
        try:
            # Option 1: Nutanix Code Review Dataset
            dataset = load_dataset("Nutanix/code-review-dataset")
            print(f"✅ Loaded dataset with {len(dataset['train'])} examples")
            return dataset
        except:
            print("⚠️ Could not load Nutanix dataset, trying alternative...")
            
            # Option 2: Code Refinement Dataset
            try:
                dataset = load_dataset("code_x_glue_cc_code_refinement")
                return dataset
            except:
                print("❌ Could not load any dataset")
                return None
    
    def load_local_dataset(self, file_path):
        """Load dataset from local CSV/JSON file"""
        print(f"📥 Loading local dataset from {file_path}...")
        
        if file_path.endswith('.csv'):
            df = pd.read_csv(file_path)
        elif file_path.endswith('.json'):
            with open(file_path, 'r') as f:
                data = json.load(f)
            df = pd.DataFrame(data)
        else:
            raise ValueError("File must be CSV or JSON")
        
        # Expected columns: 'code', 'review', 'language'
        dataset = Dataset.from_pandas(df)
        print(f"✅ Loaded {len(dataset)} examples")
        return dataset
    
    def prepare_dataset(self, dataset):
        """Prepare dataset for training"""
        print("🔄 Preprocessing dataset...")
        
        def preprocess_function(examples):
            # Input: code with language
            inputs = [
                f"Review this {lang} code:\n{code}" 
                for code, lang in zip(examples['code'], examples['language'])
            ]
            
            # Target: review feedback
            targets = examples['review']
            
            # Tokenize
            model_inputs = self.tokenizer(
                inputs,
                max_length=512,
                truncation=True,
                padding='max_length'
            )
            
            # Tokenize targets
            labels = self.tokenizer(
                targets,
                max_length=256,
                truncation=True,
                padding='max_length'
            )
            
            model_inputs['labels'] = labels['input_ids']
            return model_inputs
        
        # Process dataset
        processed_dataset = dataset.map(
            preprocess_function,
            batched=True,
            remove_columns=dataset.column_names
        )
        
        print("✅ Dataset preprocessed")
        return processed_dataset
    
    def train(self, train_dataset, eval_dataset=None, output_dir="./trained_model"):
        """Train the model"""
        print("🚀 Starting training...")
        
        # Training arguments
        training_args = TrainingArguments(
            output_dir=output_dir,
            num_train_epochs=3,
            per_device_train_batch_size=4,
            per_device_eval_batch_size=4,
            warmup_steps=500,
            weight_decay=0.01,
            logging_dir='./logs',
            logging_steps=100,
            save_steps=1000,
            evaluation_strategy="steps" if eval_dataset else "no",
            eval_steps=500 if eval_dataset else None,
            save_total_limit=2,
            load_best_model_at_end=True if eval_dataset else False,
        )
        
        # Data collator
        data_collator = DataCollatorForSeq2Seq(
            self.tokenizer,
            model=self.model,
            padding=True
        )
        
        # Initialize trainer
        trainer = Trainer(
            model=self.model,
            args=training_args,
            train_dataset=train_dataset,
            eval_dataset=eval_dataset,
            data_collator=data_collator,
        )
        
        # Train
        print("⏳ Training in progress...")
        trainer.train()
        
        # Save model
        print(f"💾 Saving model to {output_dir}...")
        self.model.save_pretrained(output_dir)
        self.tokenizer.save_pretrained(output_dir)
        
        print("✅ Training complete!")
        return trainer


def main():
    """Main training pipeline"""
    
    print("="*60)
    print("AI Code Reviewer - Model Training")
    print("="*60)
    
    # Initialize trainer
    trainer = CodeReviewTrainer()
    
    # Choose dataset source
    print("\n📊 Dataset Options:")
    print("1. Hugging Face (Nutanix/code-review-dataset)")
    print("2. Local CSV/JSON file")
    print("3. Custom synthetic dataset")
    
    choice = input("\nSelect option (1/2/3): ").strip()
    
    if choice == "1":
        # Load from Hugging Face
        dataset = trainer.load_huggingface_dataset()
        if dataset is None:
            print("❌ Failed to load dataset. Exiting.")
            return
        
        # Split dataset
        train_dataset = dataset['train']
        eval_dataset = dataset.get('validation', None)
        
    elif choice == "2":
        # Load from local file
        file_path = input("Enter file path (CSV/JSON): ").strip()
        dataset = trainer.load_local_dataset(file_path)
        
        # Split dataset (80/20)
        split_dataset = dataset.train_test_split(test_size=0.2)
        train_dataset = split_dataset['train']
        eval_dataset = split_dataset['test']
        
    elif choice == "3":
        # Create synthetic dataset
        print("📝 Creating synthetic dataset...")
        train_dataset, eval_dataset = create_synthetic_dataset()
    
    else:
        print("❌ Invalid choice. Exiting.")
        return
    
    # Prepare dataset
    train_dataset = trainer.prepare_dataset(train_dataset)
    if eval_dataset:
        eval_dataset = trainer.prepare_dataset(eval_dataset)
    
    # Train model
    trainer.train(train_dataset, eval_dataset)
    
    print("\n" + "="*60)
    print("🎉 Model training completed successfully!")
    print("Model saved to: ./trained_model")
    print("="*60)


def create_synthetic_dataset():
    """Create a small synthetic dataset for testing"""
    data = [
        {
            "code": "def add(a, b):\n    return a + b",
            "review": "Good function but missing type hints and docstring. Consider adding documentation.",
            "language": "python"
        },
        {
            "code": "function sum(x, y) {\n    var result = x + y;\n    return result;\n}",
            "review": "Use 'const' or 'let' instead of 'var' for better scope control.",
            "language": "javascript"
        },
        {
            "code": "public int multiply(int a, int b) {\n    return a * b;\n}",
            "review": "Simple and clear. Consider adding JavaDoc comments for better documentation.",
            "language": "java"
        },
        {
            "code": "def divide(a, b):\n    return a / b",
            "review": "Missing error handling for division by zero. Add try-except block.",
            "language": "python"
        },
        {
            "code": "const greet = (name) => {\n    console.log('Hello ' + name);\n}",
            "review": "Good use of arrow function. Consider using template literals instead of string concatenation.",
            "language": "javascript"
        }
    ]
    
    # Create multiple copies for training
    expanded_data = data * 200  # 1000 examples
    
    df = pd.DataFrame(expanded_data)
    dataset = Dataset.from_pandas(df)
    
    # Split 80/20
    split_dataset = dataset.train_test_split(test_size=0.2)
    return split_dataset['train'], split_dataset['test']


if __name__ == "__main__":
    main()