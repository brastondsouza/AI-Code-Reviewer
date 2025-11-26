import sys
import json
import re

def analyze_and_fix_code(code, language):
    """Analyze code and automatically generate fixed version"""
    issues = []
    fixes_applied = []
    fixed_code = code
    
    # Language-specific fixes
    if language.lower() == 'python':
        fixed_code, python_issues, python_fixes = fix_python_code(fixed_code)
        issues.extend(python_issues)
        fixes_applied.extend(python_fixes)
    elif language.lower() in ['javascript', 'js']:
        fixed_code, js_issues, js_fixes = fix_javascript_code(fixed_code)
        issues.extend(js_issues)
        fixes_applied.extend(js_fixes)
    
    # Common fixes for all languages
    fixed_code, common_issues, common_fixes = apply_common_fixes(fixed_code, language)
    issues.extend(common_issues)
    fixes_applied.extend(common_fixes)
    
    # Calculate score
    severity_weights = {'critical': 4, 'high': 3, 'medium': 2, 'low': 1}
    penalty = sum(severity_weights.get(issue['severity'], 1) for issue in issues)
    score = max(1, min(10, 10 - penalty * 0.8))
    
    # Identify positive aspects
    positives = []
    if len(issues) == 0:
        positives.append("No issues detected - code is clean!")
    elif len(issues) <= 2:
        positives.append("Only minor issues found")
    if len(fixes_applied) > 0:
        positives.append(f"Applied {len(fixes_applied)} automatic fixes")
    
    if not positives:
        positives.append("Code is functional")
    
    # Generate summary
    if len(fixes_applied) > 0:
        summary = f"Found {len(issues)} issues and applied {len(fixes_applied)} automatic fixes. Review the corrected code below."
    elif len(issues) > 0:
        summary = f"Found {len(issues)} issues that need attention."
    else:
        summary = "Code looks great! No issues found."
    
    return {
        "summary": summary,
        "issues": issues,
        "positiveAspects": positives,
        "overallScore": round(score, 1),
        "originalCode": code,
        "correctedCode": fixed_code if fixed_code != code else None,
        "fixesApplied": fixes_applied
    }


def fix_python_code(code):
    """Fix Python-specific issues"""
    issues = []
    fixes = []
    fixed = code
    
    # Fix 1: Add docstrings to functions
    if 'def ' in code and '"""' not in code and "'''" not in code:
        pattern = r'(def\s+(\w+)\s*\([^)]*\):)'
        matches = list(re.finditer(pattern, fixed))
        
        if matches:
            # Add docstring to first function found
            for match in matches:
                func_name = match.group(2)
                indent = len(match.group(0)) - len(match.group(0).lstrip())
                docstring = f'\n{" " * (indent + 4)}"""{func_name} function - add description here"""'
                fixed = fixed.replace(match.group(0), match.group(0) + docstring, 1)
                
                issues.append({
                    "line": None,
                    "severity": "medium",
                    "category": "best-practice",
                    "title": "Missing docstring",
                    "description": f"Function '{func_name}' lacks documentation",
                    "suggestion": "Added docstring template"
                })
                fixes.append(f"Added docstring to function '{func_name}'")
                break  # Fix first one as example
    
    # Fix 2: Replace bare except with specific exception
    if re.search(r'except\s*:', fixed):
        old_pattern = r'except\s*:'
        new_pattern = 'except Exception as e:'
        fixed = re.sub(old_pattern, new_pattern, fixed)
        
        issues.append({
            "line": None,
            "severity": "high",
            "category": "best-practice",
            "title": "Bare except clause",
            "description": "Bare except catches all exceptions",
            "suggestion": "Replaced with 'except Exception as e:'"
        })
        fixes.append("Replaced bare except with specific exception handling")
    
    # Fix 3: Add type hints
    if 'def ' in fixed and '->' not in fixed:
        # Simple type hint addition (basic example)
        pattern = r'def\s+(\w+)\s*\(([^)]*)\):'
        matches = list(re.finditer(pattern, fixed))
        
        if matches:
            match = matches[0]
            func_name = match.group(1)
            params = match.group(2)
            
            if params.strip() and ',' in params:
                # Add basic type hints
                new_signature = f"def {func_name}({params}) -> Any:"
                fixed = fixed.replace(match.group(0), new_signature, 1)
                
                issues.append({
                    "line": None,
                    "severity": "low",
                    "category": "best-practice",
                    "title": "Missing type hints",
                    "description": "Type hints improve code clarity",
                    "suggestion": "Added return type hint"
                })
                fixes.append(f"Added type hint to function '{func_name}'")
    
    # Fix 4: Replace string concatenation in loops
    if re.search(r'for\s+.*:\s*.*\+=.*["\']', fixed):
        issues.append({
            "line": None,
            "severity": "medium",
            "category": "performance",
            "title": "String concatenation in loop",
            "description": "Inefficient string concatenation detected",
            "suggestion": "Consider using list.append() and ''.join()"
        })
        # Don't auto-fix this as it requires code restructuring
    
    # Fix 5: Add missing return statements
    if 'def ' in fixed:
        functions = re.findall(r'(def\s+\w+\s*\([^)]*\):.*?)(?=\ndef|\Z)', fixed, re.DOTALL)
        for func in functions:
            if 'return' not in func and func.strip().split('\n')[-1].strip() not in ['pass', '...']:
                issues.append({
                    "line": None,
                    "severity": "low",
                    "category": "quality",
                    "title": "Function without return statement",
                    "description": "Function doesn't explicitly return a value",
                    "suggestion": "Consider adding 'return None' for clarity"
                })
                break
    
    return fixed, issues, fixes


def fix_javascript_code(code):
    """Fix JavaScript-specific issues"""
    issues = []
    fixes = []
    fixed = code
    
    # Fix 1: Replace var with let/const
    if re.search(r'\bvar\s+', fixed):
        # Replace var with let (conservative approach)
        fixed = re.sub(r'\bvar\b', 'let', fixed)
        
        issues.append({
            "line": None,
            "severity": "high",
            "category": "best-practice",
            "title": "Use of 'var' keyword",
            "description": "'var' has function scope issues",
            "suggestion": "Replaced 'var' with 'let'"
        })
        fixes.append("Replaced 'var' with 'let' for better scoping")
    
    # Fix 2: Replace == with ===
    if ' == ' in fixed and ' === ' not in fixed:
        fixed = fixed.replace(' == ', ' === ')
        fixed = fixed.replace(' != ', ' !== ')
        
        issues.append({
            "line": None,
            "severity": "medium",
            "category": "bug",
            "title": "Loose equality operator",
            "description": "'==' performs type coercion",
            "suggestion": "Replaced '==' with '===' for strict equality"
        })
        fixes.append("Replaced loose equality (==) with strict equality (===)")
    
    # Fix 3: Remove console.log statements
    console_count = fixed.count('console.log')
    if console_count > 2:
        # Comment out console.logs
        fixed = re.sub(r'(\s*)console\.log\([^)]*\);?', r'\1// console.log() - removed for production', fixed)
        
        issues.append({
            "line": None,
            "severity": "low",
            "category": "quality",
            "title": f"Multiple console.log ({console_count})",
            "description": "Console logs should not be in production",
            "suggestion": "Commented out console.log statements"
        })
        fixes.append(f"Commented out {console_count} console.log statements")
    
    # Fix 4: Add missing semicolons (basic)
    lines = fixed.split('\n')
    fixed_lines = []
    for line in lines:
        stripped = line.rstrip()
        if stripped and not stripped.endswith((';', '{', '}', ':', '//', '/*', '*/')):
            if any(keyword in stripped for keyword in ['let ', 'const ', 'var ', 'return ', '=']):
                stripped += ';'
        fixed_lines.append(stripped)
    
    if fixed_lines != lines:
        fixed = '\n'.join(fixed_lines)
        issues.append({
            "line": None,
            "severity": "low",
            "category": "quality",
            "title": "Missing semicolons",
            "description": "Inconsistent semicolon usage",
            "suggestion": "Added missing semicolons"
        })
        fixes.append("Added missing semicolons")
    
    return fixed, issues, fixes


def apply_common_fixes(code, language):
    """Apply common fixes for all languages"""
    issues = []
    fixes = []
    fixed = code
    
    # Fix 1: Remove trailing whitespace
    lines = fixed.split('\n')
    fixed_lines = [line.rstrip() for line in lines]
    if fixed_lines != lines:
        fixed = '\n'.join(fixed_lines)
        fixes.append("Removed trailing whitespace")
    
    # Fix 2: Check for hardcoded credentials (WARNING ONLY)
    secret_patterns = [
        (r'password\s*=\s*["\'][^"\']+["\']', "Hardcoded password"),
        (r'api[_-]?key\s*=\s*["\'][^"\']+["\']', "Hardcoded API key"),
    ]
    
    for pattern, desc in secret_patterns:
        if re.search(pattern, code, re.IGNORECASE):
            issues.append({
                "line": None,
                "severity": "critical",
                "category": "security",
                "title": desc + " detected",
                "description": "SECURITY RISK: Sensitive data in source code",
                "suggestion": "Use environment variables: os.getenv('PASSWORD') or process.env.API_KEY"
            })
    
    # Fix 3: Check for eval/exec (WARNING ONLY)
    if 'eval(' in code or 'exec(' in code:
        issues.append({
            "line": None,
            "severity": "critical",
            "category": "security",
            "title": "Dangerous function: eval/exec",
            "description": "SECURITY RISK: Can execute arbitrary code",
            "suggestion": "Remove eval/exec or use safe alternatives like ast.literal_eval()"
        })
    
    # Fix 4: Consistent indentation
    if '\t' in fixed and '    ' in fixed:
        # Convert tabs to spaces
        fixed = fixed.replace('\t', '    ')
        issues.append({
            "line": None,
            "severity": "low",
            "category": "quality",
            "title": "Inconsistent indentation",
            "description": "Mixed tabs and spaces",
            "suggestion": "Converted tabs to spaces"
        })
        fixes.append("Standardized indentation to spaces")
    
    return fixed, issues, fixes


def main():
    try:
        # Read input from Node.js
        input_data = sys.stdin.read()
        data = json.loads(input_data)
        
        code = data.get('code', '')
        language = data.get('language', 'unknown')
        
        # Analyze and fix code
        result = analyze_and_fix_code(code, language)
        
        # Output as JSON
        print(json.dumps(result))
        sys.exit(0)
        
    except Exception as e:
        # Return error as valid JSON
        error_result = {
            "summary": f"Error: {str(e)}",
            "issues": [{
                "line": None,
                "severity": "high",
                "category": "error",
                "title": "Analysis failed",
                "description": str(e),
                "suggestion": "Check if code is valid"
            }],
            "positiveAspects": [],
            "overallScore": 0,
            "originalCode": None,
            "correctedCode": None,
            "fixesApplied": []
        }
        print(json.dumps(error_result))
        sys.exit(1)


if __name__ == "__main__":
    main()