import { z } from "zod";

export type SchemaDialect = "gemini" | "openai";

export interface JsonSchemaNode {
  type: string;
  description?: string;
  enum?: readonly string[];
  items?: JsonSchemaNode;
  properties?: Record<string, JsonSchemaNode>;
  required?: string[];
}

function mapTypeName(
  base: "string" | "number" | "integer" | "boolean" | "array" | "object",
  dialect: SchemaDialect,
): string {
  return dialect === "gemini" ? base.toUpperCase() : base;
}

function unwrapSchema(schema: z.ZodTypeAny): z.ZodTypeAny {
  if (
    schema instanceof z.ZodDefault ||
    schema instanceof z.ZodOptional ||
    schema instanceof z.ZodNullable
  ) {
    return unwrapSchema(schema._def.innerType);
  }
  return schema;
}

function isOptionalField(schema: z.ZodTypeAny): boolean {
  return (
    schema instanceof z.ZodOptional ||
    schema instanceof z.ZodDefault ||
    schema instanceof z.ZodNullable
  );
}

export function zodToJsonSchema(
  schema: z.ZodTypeAny,
  dialect: SchemaDialect,
): JsonSchemaNode {
  const inner = unwrapSchema(schema);
  const description = inner.description ?? schema.description;

  const withDescription = (node: JsonSchemaNode): JsonSchemaNode =>
    description ? { ...node, description } : node;

  if (inner instanceof z.ZodString) {
    return withDescription({ type: mapTypeName("string", dialect) });
  }

  if (inner instanceof z.ZodNumber) {
    const isInt = inner._def.checks.some(
      (check: z.ZodNumberCheck) => check.kind === "int",
    );
    return withDescription({
      type: mapTypeName(isInt ? "integer" : "number", dialect),
    });
  }

  if (inner instanceof z.ZodBoolean) {
    return withDescription({ type: mapTypeName("boolean", dialect) });
  }

  if (inner instanceof z.ZodEnum) {
    return withDescription({
      type: mapTypeName("string", dialect),
      enum: inner._def.values as readonly string[],
    });
  }

  if (inner instanceof z.ZodArray) {
    return withDescription({
      type: mapTypeName("array", dialect),
      items: zodToJsonSchema(inner._def.type, dialect),
    });
  }

  if (inner instanceof z.ZodObject) {
    const shape = inner.shape as Record<string, z.ZodTypeAny>;
    const properties: Record<string, JsonSchemaNode> = {};
    const required: string[] = [];

    for (const [key, fieldSchema] of Object.entries(shape)) {
      properties[key] = zodToJsonSchema(fieldSchema, dialect);
      if (!isOptionalField(fieldSchema)) {
        required.push(key);
      }
    }

    const node: JsonSchemaNode = {
      type: mapTypeName("object", dialect),
      properties,
    };
    if (required.length > 0) {
      node.required = required;
    }
    return withDescription(node);
  }

  return withDescription({ type: mapTypeName("string", dialect) });
}
