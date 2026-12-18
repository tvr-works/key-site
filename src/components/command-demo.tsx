import type { CSSProperties } from "react"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  runCommand,
  runExamples,
  useExamples,
} from "@/content/command-walkthrough"

export function CommandDemo({
  mode,
  index,
  progress,
  onSelect,
  paused,
}: {
  mode: "use" | "run"
  index: number
  progress: number
  onSelect: (index: number) => void
  paused: boolean
}) {
  const examples = mode === "run" ? runExamples : useExamples
  const step = examples[index]
  const command = "mappings" in step ? runCommand(step) : step.command
  const exampleId = `${mode}-example`

  return (
    <figure
      className="command-demo"
      data-mode={mode}
      aria-label={
        mode === "run"
          ? "Run a command with secrets"
          : "Key command walkthrough"
      }
    >
      <div className="demo-terminal">
        <div
          className="demo-screen"
          aria-live={paused ? "polite" : "off"}
          aria-atomic="true"
          id={exampleId}
        >
          <div className="demo-scene" key={step.label}>
            <pre className="demo-command">
              <code>
                {command.split(/(\bkey\b|-- .+$)/).map((part, i) =>
                  part === "key" ? (
                    <span className="demo-tool" key={i}>
                      {part}
                    </span>
                  ) : part.startsWith("-- ") ? (
                    <span key={i} className="inline-block">
                      {part}
                    </span>
                  ) : (
                    part
                  )
                )}
              </code>
            </pre>
            {"mappings" in step && (
              <table className="demo-mappings">
                <thead>
                  <tr>
                    <th scope="col">Vault entry</th>
                    <th scope="col">Environment variable</th>
                  </tr>
                </thead>
                <tbody>
                  {step.mappings.map(({ entry, variable }) => (
                    <tr key={variable}>
                      <td>
                        {entry}
                        <ArrowRight aria-hidden="true" />
                      </td>
                      <td>{variable}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="demo-explanation">{step.explanation}</p>
          </div>
        </div>
      </div>
      <fieldset
        className="demo-steps"
        style={{ "--step-progress": progress } as CSSProperties}
      >
        <legend className="sr-only">
          {mode === "run" ? "Run examples" : "Command examples"}
        </legend>
        {examples.map((item, stepIndex) => (
          <Button
            key={item.label}
            variant="command"
            aria-pressed={index === stepIndex}
            aria-controls={exampleId}
            onClick={() => onSelect(stepIndex)}
          >
            <span className="demo-step-number">0{stepIndex + 1}</span>{" "}
            {item.label}
          </Button>
        ))}
      </fieldset>
    </figure>
  )
}
