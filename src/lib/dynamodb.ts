import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  DeleteCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

const region = process.env.AWS_REGION || "us-east-1";
const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
const tableName = process.env.AWS_DYNAMODB_TABLE_NAME || "CampusAI";

// Build-time safety: Don't crash if credentials are empty during build, but throw descriptive error at runtime.
const isConfigured = !!(accessKeyId && secretAccessKey);

let client: DynamoDBClient;
let docClient: DynamoDBDocumentClient;

if (isConfigured) {
  client = new DynamoDBClient({
    region,
    credentials: {
      accessKeyId: accessKeyId!,
      secretAccessKey: secretAccessKey!,
    },
  });
  docClient = DynamoDBDocumentClient.from(client, {
    marshallOptions: {
      removeUndefinedValues: true,
      convertEmptyValues: true,
    },
  });
} else {
  // Mock client or lazy initializer for build step
  client = new DynamoDBClient({ region });
  docClient = DynamoDBDocumentClient.from(client);
}

function checkConfig() {
  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    throw new Error(
      "AWS credentials (AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY) are missing in environment variables."
    );
  }
}

export const db = {
  tableName,
  
  // Get an item
  async get(pk: string, sk: string) {
    checkConfig();
    try {
      const response = await docClient.send(
        new GetCommand({
          TableName: tableName,
          Key: { PK: pk, SK: sk },
        })
      );
      return response.Item || null;
    } catch (error) {
      console.error("DynamoDB Get Error:", error);
      throw error;
    }
  },

  // Put an item
  async put(item: Record<string, any>) {
    checkConfig();
    try {
      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: item,
        })
      );
      return item;
    } catch (error) {
      console.error("DynamoDB Put Error:", error);
      throw error;
    }
  },

  // Query by PK
  async queryByPK(pk: string, skPrefix?: string) {
    checkConfig();
    try {
      let keyCondition = "PK = :pk";
      const expressionAttributeValues: Record<string, any> = {
        ":pk": pk,
      };

      if (skPrefix) {
        keyCondition += " AND begins_with(SK, :skPrefix)";
        expressionAttributeValues[":skPrefix"] = skPrefix;
      }

      const response = await docClient.send(
        new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: keyCondition,
          ExpressionAttributeValues: expressionAttributeValues,
        })
      );
      return response.Items || [];
    } catch (error) {
      console.error("DynamoDB Query Error:", error);
      throw error;
    }
  },

  // Delete an item
  async delete(pk: string, sk: string) {
    checkConfig();
    try {
      await docClient.send(
        new DeleteCommand({
          TableName: tableName,
          Key: { PK: pk, SK: sk },
        })
      );
      return true;
    } catch (error) {
      console.error("DynamoDB Delete Error:", error);
      throw error;
    }
  },

  // Update specific fields of an item
  async update(
    pk: string,
    sk: string,
    updateExpression: string,
    expressionAttributeValues: Record<string, any>,
    expressionAttributeNames?: Record<string, string>
  ) {
    checkConfig();
    try {
      const response = await docClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { PK: pk, SK: sk },
          UpdateExpression: updateExpression,
          ExpressionAttributeValues: expressionAttributeValues,
          ExpressionAttributeNames: expressionAttributeNames,
          ReturnValues: "ALL_NEW",
        })
      );
      return response.Attributes || null;
    } catch (error) {
      console.error("DynamoDB Update Error:", error);
      throw error;
    }
  },
};
