# AWS deployment

MeetWhere uses one AWS Lambda Event Function in Singapore (ap-southeast-1). Mangum adapts the existing FastAPI app to the Lambda Function URL event format. The same HTTPS URL serves React, CSS, JavaScript and all API routes. No always-running server, API Gateway, ECR repository, database, NAT gateway or S3 bucket is required.

No AWS resources have been created.

## Cost

Lambda has an ongoing monthly [free usage allowance](https://aws.amazon.com/lambda/pricing/) for existing as well as new AWS customers. No promotional credits are required. Check the remaining account-wide allowances before deployment.

| Resource | Monthly free allowance |
|---|---|
| Lambda invocations | 1 million |
| Lambda compute | 400,000 GB-seconds |
| Internet data transfer out | 100 GB across eligible AWS services |
| CloudWatch Logs | 5 GB across eligible log usage |

Function URLs have no separate endpoint fee. See [data transfer pricing](https://aws.amazon.com/about-aws/global-infrastructure/global-network/faqs/) and [CloudWatch pricing](https://aws.amazon.com/cloudwatch/pricing/).

For example, 10,000 requests at 256 MB with an assumed billed duration of 250 ms each use 625 GB-seconds of compute. This is an illustration, not a measured AWS performance estimate. Every frontend asset request also invokes the function. Six months of small demo usage can cost USD 0 if all allowances are available and usage remains within them each month. Overage, tax and other account usage can still cause charges.

Before public deployment, enable Free Tier usage alerts and create a zero-spend budget in the Billing console. Alerts are delayed and are not a hard billing cap. Reserve only two concurrent executions, keep the timeout at 10 seconds and avoid provisioned concurrency. Reserved concurrency limits throughput but is not a monthly spending cap.

## Build and test locally

```powershell
docker build --platform linux/amd64 --provenance=false --target lambda-package -t meetwhere:lambda .
docker build --platform linux/amd64 --provenance=false --target lambda-zip --output type=local,dest=dist .
docker run --rm -d --name meetwhere-lambda-check -p 127.0.0.1:19000:8080 meetwhere:lambda
python scripts/smoke_lambda.py
docker stop meetwhere-lambda-check
```

The output is dist/meetwhere.zip. Docker builds Linux-compatible Python dependencies against the official Lambda Python 3.13 image, and the local runtime emulator tests the same handler and files. The archive is directly uploaded to Lambda; no container registry is needed. Do not commit generated ZIP files.

## Prerequisites

- AWS CLI v2 with explicitly authorised temporary credentials
- IAM role named meetwhere-lambda; use the trust and logs-only policy templates in this directory
- a deployer authorised to manage only the MeetWhere function, execution role and log group; use iam-deployer-policy.json as a starting policy, replacing ACCOUNT_ID with your AWS account ID
- check the Free Tier usage and billing alerts before proceeding

The execution role has no database, storage, IAM, or other AWS service permissions beyond writing this function's logs. The function does not require a VPC or AWS keys.

## Deploy

Run the following only after approving public deployment and the possibility of charges. The commands use the existing account, not a new Free Tier account.

1. Verify the intended AWS account and prepare the logs and execution role.

   ```powershell
   $account = aws sts get-caller-identity --query Account --output text
   aws logs create-log-group --region ap-southeast-1 --log-group-name /aws/lambda/meetwhere
   aws logs put-retention-policy --region ap-southeast-1 --log-group-name /aws/lambda/meetwhere --retention-in-days 7
   aws iam create-role --role-name meetwhere-lambda --assume-role-policy-document file://infrastructure/lambda-role-trust.json
   $policy = (Get-Content -Raw infrastructure/lambda-role-policy.json).Replace('ACCOUNT_ID', $account)
   $policyFile = Join-Path $env:TEMP 'meetwhere-lambda-logs.json'
   [IO.File]::WriteAllText($policyFile, $policy)
   aws iam put-role-policy --role-name meetwhere-lambda --policy-name MeetWhereLogs --policy-document "file://$policyFile"
   $role = aws iam get-role --role-name meetwhere-lambda --query Role.Arn --output text
   ```

   Wait for IAM role propagation before creating the function. Stop if any command fails and resolve the error before proceeding.

2. Upload the locally built ZIP.

   ```powershell
   aws lambda create-function --region ap-southeast-1 --function-name meetwhere --runtime python3.13 --architectures x86_64 --handler backend.app.lambda_handler.handler --role $role --zip-file fileb://dist/meetwhere.zip --memory-size 256 --timeout 10 --environment 'Variables={MEETWHERE_TRANSFER_MINUTES=4}'
   aws lambda wait function-active-v2 --region ap-southeast-1 --function-name meetwhere
   aws lambda put-function-concurrency --region ap-southeast-1 --function-name meetwhere --reserved-concurrent-executions 2
   if ($LASTEXITCODE -ne 0) { throw "Could not set reserved concurrency; do not publish" }
   ```

3. After confirming the billing controls, create the public HTTPS Function URL and grant URL-only public access.

   ```powershell
   aws lambda create-function-url-config --region ap-southeast-1 --function-name meetwhere --auth-type NONE --invoke-mode BUFFERED
   aws lambda add-permission --region ap-southeast-1 --function-name meetwhere --statement-id PublicFunctionUrl --action lambda:InvokeFunctionUrl --principal '*' --function-url-auth-type NONE
   aws lambda add-permission --region ap-southeast-1 --function-name meetwhere --statement-id PublicInvokeViaUrl --action lambda:InvokeFunction --principal '*' --invoked-via-function-url
   $url = aws lambda get-function-url-config --region ap-southeast-1 --function-name meetwhere --query FunctionUrl --output text
   python scripts/smoke_test.py --base-url $url
   ```

   Anyone with the URL can use the planner. The URL policy does not allow direct public Lambda API invocations. No broad CORS policy is needed because the frontend and API share the same origin.

4. Verify the application in the browser and check CloudWatch Invocations, Duration, Errors and Throttles metrics. The health endpoint is /api/health. Check actual billing and usage regularly.

## Update

Rebuild dist/meetwhere.zip and run the local tests before replacing the function code.

```powershell
aws lambda update-function-code --region ap-southeast-1 --function-name meetwhere --zip-file fileb://dist/meetwhere.zip
aws lambda wait function-updated-v2 --region ap-southeast-1 --function-name meetwhere
python scripts/smoke_test.py --base-url $url
```

## Teardown

To stop requests immediately, set reserved concurrency to 0.

```powershell
aws lambda put-function-concurrency --region ap-southeast-1 --function-name meetwhere --reserved-concurrent-executions 0
```

To permanently remove only MeetWhere resources after confirming their names:

```powershell
aws lambda delete-function-url-config --region ap-southeast-1 --function-name meetwhere
aws lambda delete-function --region ap-southeast-1 --function-name meetwhere
aws logs delete-log-group --region ap-southeast-1 --log-group-name /aws/lambda/meetwhere
aws iam delete-role-policy --role-name meetwhere-lambda --policy-name MeetWhereLogs
aws iam delete-role --role-name meetwhere-lambda
```

Verify that the function is removed and monitor the billing console for delayed charges. Remove project-specific budgets only if no longer needed.

## References

- [Lambda ZIP deployment](https://docs.aws.amazon.com/lambda/latest/dg/python-package.html)
- [Function URL configuration](https://docs.aws.amazon.com/lambda/latest/dg/urls-configuration.html)
- [Function URL permissions](https://docs.aws.amazon.com/lambda/latest/dg/urls-auth.html)
- [Lambda concurrency controls](https://docs.aws.amazon.com/lambda/latest/dg/configuration-concurrency.html)
- [AWS Budgets and alert delays](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html)
