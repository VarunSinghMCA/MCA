import boto3

ec2 = boto3.client('ec2')

response = ec2.describe_instances()

print("\nEC2 INSTANCE DETAILS\n")

for reservation in response['Reservations']:
    for instance in reservation['Instances']:

        instance_id = instance.get('InstanceId', 'N/A')
        instance_type = instance.get('InstanceType', 'N/A')
        state = instance['State']['Name']
        public_ip = instance.get('PublicIpAddress', 'N/A')
        az = instance['Placement']['AvailabilityZone']

        # Extract Name tag
        name = "N/A"
        if 'Tags' in instance:
            for tag in instance['Tags']:
                if tag['Key'] == 'Name':
                    name = tag['Value']

        print("Instance ID:", instance_id)
        print("Name:", name)
        print("Type:", instance_type)
        print("State:", state)
        print("Public IP:", public_ip)
        print("Availability Zone:", az)
        print("-" * 40)